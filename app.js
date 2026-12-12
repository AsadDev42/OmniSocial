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
const PLATFORM_DEFS=[
 {
  "name": "Instagram",
  "limit": 2200,
  "best": "19:30",
  "bestLabel": "7–9 PM",
  "who": "@pixel_2tech",
  "handle": "Pixel2Tech",
  "color": "#e1306c",
  "hint": "@asadf_creations aur @pixel_2tech, dono alag connect karo",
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
  "hint": "Candy Page ya Pixel2Tech page",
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
  "hint": "Group admin access chahiye. MCP support abhi confirm nahi, direct OAuth roadmap mein hai",
  "mcp": "Roadmap, abhi manual"
 },
 {
  "name": "LinkedIn Profile",
  "limit": 3000,
  "best": "10:00",
  "bestLabel": "Tue–Thu, 9–11 AM",
  "who": "Asad Farooq",
  "handle": "Asad Farooq",
  "color": "#0a66c2",
  "hint": "Apna personal profile",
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
  "hint": "Company page, profile se alag connect hota hai",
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
  "hint": "Apna channel. Limit description ki hai, title 100 characters",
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
  "hint": "Apna account",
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
  "hint": "Apna account",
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
  "hint": "Apna account",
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
  "hint": "Business account aur board chahiye",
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
  "hint": "Public profile. Caption limit takreeban hai, media asal cheez hai",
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
  "hint": "Upload-Post par message/template connect hai, feed post nahi. Broadcast ke liye opt-in lazmi",
  "mcp": "Upload-Post, sirf message"
 },
 {
  "name": "Telegram Channel",
  "limit": 4096,
  "best": "20:00",
  "bestLabel": "7–10 PM",
  "who": "@pixel2tech",
  "handle": "Pixel2Tech",
  "color": "#229ed9",
  "hint": "Bot token aur channel/chat ID se connect hota hai",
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
  "hint": "Server mein bot add karke channel chuno",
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
  "hint": "Subreddit ke rules pehle parho. BulkPublish ki nayi list mein nahi hai",
  "mcp": "Upload-Post"
 },
 {
  "name": "Google Business Profile",
  "limit": 1500,
  "best": "10:00",
  "bestLabel": "9–11 AM",
  "who": "Pixel2Tech",
  "handle": "Pixel2Tech",
  "color": "#4285f4",
  "hint": "Business location chahiye. Post 1,500 characters tak",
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
  "hint": "Handle aur app password se connect hota hai, asal password nahi",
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
  "hint": "Limit instance par hai, 500 aam hai",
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
  "hint": "Apna blog",
  "mcp": "BulkPublish"
 }
];
const LIMITS=Object.fromEntries(PLATFORM_DEFS.map(p=>[p.name,p.limit]));
const BEST=Object.fromEntries(PLATFORM_DEFS.map(p=>[p.name,p.best]));
const CONNECT_PLATFORMS=PLATFORM_DEFS;
const TEMPLATES=[
 ["Reel hook","Stop scrolling. Ye 3 second mein seekho: [topic]. Save karo, kaam ayega."],
 ["Before / after","Before vs after, farq dekho. Konsa style pasand aya? Comment karo."],
 ["Client ka result","Is brand ke liye [jo asal mein hua, wahi likho]. Apni brand ke liye DM karo."],
 ["Tutorial","Step 1, 2, 3. Bas itna simple hai. Follow karo roz ki tips ke liye."],
 ["LinkedIn post","5 saal video editing mein aik cheez seekhi: [lesson]. Aap ka tajurba kya hai?"],
 ["Slots wali post","Is haftay [jitnay slots asal mein hain] baqi hain. Reel editing ke liye DM karo."]];
const TAGSETS=[
 ["Video editing","#videoeditor #videoediting #premierepro #aftereffects #reels #shorts"],
 ["Design","#graphicdesign #designer #figma #branding #uiux #designinspiration"],
 ["Pixel2Tech","#pixel2tech #digitalagency #webdesign #seo #socialmediamarketing"],
 ["AI video","#aivideo #higgsfield #veo3 #midjourney #aicreator #genai"],
 ["Freelance","#freelancer #remotework #videoeditorforhire #contentcreator"]];
const WEEK=[["Monday","Tutorial reel"],["Tuesday","LinkedIn post, saath design post"],["Wednesday","Before/after reel"],
 ["Thursday","Client ka result ya testimonial"],["Friday","AI video experiment"],["Saturday","Behind the scenes"],["Sunday","Haftay ka recap, aglay haftay ka teaser"]];
const PROMPTS=[
 ["Caption likhwana","Meri is reel ke liye 3 caption options likho: hook pehli line mein, short, CTA akhir mein, 5 hashtags."],
 ["Content ideas","Video editor ke liye is haftay ke 7 reel ideas do, har aik ka hook bhi likho."],
 ["LinkedIn post","Mere tajurbay par LinkedIn post likho: simple English, short lines, akhir mein sawal."],
 ["Outreach DM","Is brand ke liye short English DM likho: Hello se shuru, aik asal masla, soft close, koi double dash nahi."]];
const _debTimers={};function debouncedRender(fn){clearTimeout(_debTimers[fn]);_debTimers[fn]=setTimeout(()=>window[fn]&&window[fn](),180);}
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){toast("Save nahi hua, browser storage bhara hai. Library se backup export karke purana data saaf karo");return false}}};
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
const STATUS_LABEL={draft:"Draft",review:"Review mein hai",ready:"Ready",posted:"Posted"};
const OUT_LABEL={sent:"DM gaya",followup:"Follow-up 1",followup2:"Follow-up 2",replied:"Jawab aa gaya",closed:"Band"};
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
let editId=null,toastTimer=null,preEditDraft=null;
/* Employees: team ki list is browser mein rehti hai, backend ki zarurat nahi.
   Post kis employee ko di gayi, wo alag nakshe (post id -> employee id) mein
   hai, taake post ki apni shakl aur server sync na badle. */
const EMP_ROLES={editor:"مدیر",admin:"منتظم",viewer:"ناظر"};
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
      role:EMP_ROLES[e.role]?e.role:"editor",
      added:typeof e.added==="string"?e.added.slice(0,10):""}));
}
let employees=sanitizeEmployees(store.get("sm-employees",[]));
let assignees=(()=>{const v=store.get("sm-assign",{});return v&&typeof v==="object"&&!Array.isArray(v)?v:{};})();
const selectedPosts=new Set();
let showAllPlatforms=false;
const esc=s=>String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
const escArg=s=>esc(JSON.stringify(String(s??"")).slice(1,-1));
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
function sanitizePosts(v){const rows=dedupeIds(_arr(v).slice(0,50000) /* Cycle 34 (842): pehle valid 5,000, kharab rows asal ko nahi kaat-tin */.filter(x=>x&&typeof x==="object"&&resolvePlatform(x.platform)&&hasVisible(_str(x.text,70000))) /* Cycle 30 (753) */.map(x=>({id:numId(x.id),platform:resolvePlatform(x.platform), /* Cycle 19 (520): anjaan platform Instagram nahi banta, khali post nahi rehti */text:_str(x.text,70000),comment:hasVisible(_str(x.comment,5000))?_str(x.comment,5000):"" /* Cycle 31 (773) */,media:dataMediaOk(x.media)?x.media.trim():(safeUrl(x.media).length<=500?safeUrl(x.media):"") /* Cycle 22 (573): 500 se lamba link sync gira deta tha */,date:normDate39(x.date) /* Cycle 15 (405) + Cycle 39 (937) */,time:normTime(x.time),status:normEnum38(x.status,Object.keys(STATUS_LABEL),"draft") /* Cycle 38 (922/931) */ /* Cycle 25 (654) */,recycle:normRecycle39(x.recycle) /* Cycle 39 (945) */,order:Number.isFinite(_num(x.order??x.sort_order))?Math.min(100000000,Math.max(0,Math.round(_num(x.order??x.sort_order)))):0 /* Cycle 23 (613) */,account:(linkLikeAccount(_str(x.account,120))||badHandleShape(_str(x.account,120))||/^@+$/.test(normHandle40(_str(x.account,120)) /* Cycle 40 (957) */)||invisibleHandle(_str(x.account,120)))?"":normHandle40(_str(x.account,120)) /* Cycle 40 (957) */ /* Cycle 32 (808) */ /* Cycle 25 (667) + Cycle 26 (672) + Cycle 31 (773) */, /* Cycle 19 (520) */workspace_id:serverId(x.workspace_id)||null,workspace_name:_str(x.workspace_name,120).trim() /* Cycle 32 (808) */,server_id:serverId(x.server_id)||null,post_type:normEnum38(x.post_type,["post","reel","story","carousel","video","text"],"post"),timezone:normTz38(x.timezone) /* Cycle 38 (920/931) */, /* Cycle 15 (399) */result_reach:Math.min(1000000000000,Math.max(0,Math.floor(_num(x.result_reach)||0))),result_saves:Math.min(1000000000000,Math.max(0,Math.floor(_num(x.result_saves)||0))),result_clicks:Math.min(1000000000000,Math.max(0,Math.floor(_num(x.result_clicks)||0))),history:(()=>{let h=x.history;if(typeof h==="string"){try{h=JSON.parse(h)}catch(e){h=[]}}return Array.isArray(h)?h.slice(-30).map(e=>e&&typeof e==="object"?{...e,at:normDate39(e.at)}:e).filter(e=>e&&validDate(e.at)&&e.at<=karachiDate() /* Cycle 39 (937) */&&hasVisible(_str(e.what,120))&&typeof e.what==="string"&&e.what.length<=1920).map(e=>({at:e.at,what:_str(e.what,120)})) /* Cycle 33 (821) */:[] /* Cycle 25 (668) + Cycle 30 (763) */})(),variants:(()=>{let v=x.variants;if(typeof v==="string"){try{v=JSON.parse(v)}catch(e){v={}}}return (v&&typeof v==="object"&&!Array.isArray(v))?Object.fromEntries(Object.entries(v).map(([k,val])=>[resolvePlatform(k),val]).filter(([k],i,arr)=>k&&Object.hasOwn(LIMITS,k)&&arr.findIndex(x=>x[0]===k)===i) /* Cycle 25 (654) + Cycle 39 (953): ig wali variant key bhi asal platform hai, pehli jeet-ti hai */.slice(0,19).map(([k,val])=>[k,(typeof val==="string"&&val.length<=LIMITS[k]*16&&hasVisible(_clean(val)))?sliceChars(_clean(val),LIMITS[k]):""]) /* Cycle 33 (821) */ /* Cycle 31 (773): na-dikhne wali variant saaf */ /* Cycle 27 (703): variant mein control/bidi nahi rehta, warna sync girta tha */ /* Cycle 18 (480) */) /* Cycle 15 (404): Facebook wali lambi variant 3000 par nahi kat-ti */:{}})() /* Cycle 12 (340): string wali history/variants bhi utni hi saaf hoti hai jitni object wali */})));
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
const INBOX_LABEL={new:"Naya",read:"Parha",replied:"Jawab diya",closed:"Band"};
function sanitizeInbox(v){return dedupeIds(_arr(v).slice(0,50000) /* Cycle 34 (842) */.filter(x=>x&&typeof x==="object"&&hasVisible(_str(x.message,5000))) /* Cycle 30 (753) */.map(x=>({id:numId(x.id),platform:resolvePlatform(x.platform)||"",account:(linkLikeAccount(_str(x.account,120))||badHandleShape(_str(x.account,120))||/^@+$/.test(normHandle40(_str(x.account,120)) /* Cycle 40 (957) */)||invisibleHandle(_str(x.account,120)))?"":normHandle40(_str(x.account,120)) /* Cycle 40 (957) */ /* Cycle 32 (808) */ /* Cycle 25 (667) + Cycle 26 (672) + Cycle 31 (773) */,sender: /* Cycle 19 (520) + Cycle 26 (687) + Cycle 27 (706): link ya sirf @ wala sender naam nahi hai */(linkLikeAccount(_str(x.sender,120))||/^@+$/.test(_str(x.sender,120).trim())||invisibleHandle(_str(x.sender,120))||(_str(x.sender,120).trim().startsWith("@")&&badHandleShape(_str(x.sender,120))))?"":_str(x.sender,120).trim() /* Cycle 32 (808) */ /* Cycle 31 (773) */,message:_str(x.message,5000),reply:_str(x.reply,5000),status:normEnum38(x.status,Object.keys(INBOX_LABEL),"new") /* Cycle 38 (931) */ /* Cycle 25 (654) */,received_at:normDate39(x.received_at)&&normDate39(x.received_at)<=karachiDate()?normDate39(x.received_at):karachiDate() /* Cycle 39 (937) */ /* Cycle 21 (562) */ /* Cycle 18 (489/494) */})).slice(0,5000)); /* Cycle 34 (842) */}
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
const isPlaceholderHandle=h=>/lagana hai$/i.test(String(h||"").trim())||["Account","Channel","Group lagana hai"].includes(String(h||"").trim());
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
function snapshotAll(){return JSON.parse(JSON.stringify({posts:posts,outreach:outreach,stats:stats,bio:bio,notes:notes,connected:connected,customItems:customItems,mediaLinks:mediaLinks,inbox:inbox,employees:employees,assignees:assignees}));}
function restoreAll(snap){posts=snap.posts;outreach=snap.outreach;stats=snap.stats;bio=snap.bio;notes=snap.notes;connected=snap.connected;if(snap.customItems)customItems=snap.customItems;if(snap.mediaLinks)mediaLinks=snap.mediaLinks;if(snap.inbox)inbox=snap.inbox;if(snap.employees)employees=snap.employees;if(snap.assignees)assignees=snap.assignees;}
function saveAll(){
  // Cycle 6 (213): pehle temp keys, phir asal. Beech mein fail ho to
  // purana data aadha naya aadha purana nahi banta.
  const pairs=[["sm-posts",posts],["sm-outreach",outreach],["sm-stats",stats],["sm-bio",bio],["sm-notes",notes],["sm-connected",connected],["sm-custom",customItems],["sm-media",mediaLinks],["sm-inbox",inbox],["sm-employees",employees],["sm-assign",assignees]];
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
  const b=document.getElementById("add-post-btn");if(b)b.textContent="Queue mein daalo";}
function copyText(txt,msg){
  const done=()=>toast(msg),fail=()=>toast("Copy nahi hua, khud select karke copy karo");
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
function askDialog(msg,withInput,def,type){
  // Cycle 8 (237): do dialog aik saath ayein to doosra line mein lagta
  // hai, pehla promise atka nahi rehta
  if(askResolve)return new Promise(resolve=>askQueue.push([msg,withInput,def,type,resolve]));
  return new Promise(resolve=>{
    const dlg=document.getElementById("ask-dialog");
    const input=document.getElementById("ask-input");
    document.getElementById("ask-msg").textContent=msg;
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
  if(next)askDialog(next[0],next[1],next[2],next[3]).then(next[4]);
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
const askConfirm=msg=>askDialog(msg,false);
const askPrompt=(msg,def,type)=>askDialog(msg,true,def,type);
function dueCount(){return outreach.filter(isDue).length;}
function setCount(id,txt){const el=document.getElementById(id);if(el)el.textContent=txt;}
function renderNavCounts(){
  const freshInbox=inbox.filter(x=>x.status==="new").length;
  const ready=posts.filter(p=>p.status==="ready").length;
  setCount("nav-queue",(posts.length?plural(posts.length,"post","posts")+(ready?", "+ready+" ready":""):"")
    +(typeof shareNewsCount!=="undefined"&&shareNewsCount?", "+shareNewsCount+" naya client jawab":""));
  const due=dueCount();
  setCount("nav-outreach",(due?due+" due":"")+(freshInbox?(due?", ":"")+freshInbox+" naya jawab":"")||(outreach.length?plural(outreach.length,"brand","brands"):""));
  setCount("nav-connect",connectedAccountCount()+"/"+Math.max(PLATFORMS.length,connectedAccountCount())+" accounts"); /* Cycle 21 (563): ginati kul se zyada nahi dikhti */
  /* Cycle 23 (614): anay wali post asal due waqt par hai, device tareekh par nahi */
  const upcoming=posts.filter(p=>p.status!=="posted"&&p.date&&postDueMs(p)>=Date.now()).length;
  setCount("nav-calendar",upcoming?upcoming+" anay wali":"");
  setCount("nav-accounts",PLATFORMS.length+" accounts");
  setCount("nav-analytics",stats.length?plural(stats.length,"record","records"):"");
  setCount("nav-library",(bio.length+TAGSETS.length+PROMPTS.length+customItems.length+mediaLinks.length)+" cheezain");
  let draft="";try{const dv2=JSON.parse(localStorage.getItem("sm-composer-draft-v2")||"null");
    draft=dv2&&typeof dv2==="object"?(dv2.text||""):(localStorage.getItem("sm-composer-draft")||"");}catch(e){}
  setCount("nav-composer",String(draft).trim()?"draft save hai":"");
}

document.getElementById("nav").addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b)return;
  document.querySelectorAll("nav button").forEach(x=>{x.classList.remove("active");x.removeAttribute("aria-current")});
  b.classList.add("active");b.setAttribute("aria-current","page");
  document.querySelectorAll(".section").forEach(x=>x.classList.remove("active"));
  const secEl=document.getElementById("s-"+b.dataset.s);if(secEl)secEl.classList.add("active");
  // Cycle 6 (124): sirf khula section render hota hai
  ({dashboard:renderDash,queue:renderPosts,calendar:renderCal,outreach:renderOutreach,
    accounts:renderAccounts,analytics:renderStats,whatsapp:renderWhatsApp,library:()=>{renderBio();renderLibrary();renderMediaLinks();renderCustomItems();}}[b.dataset.s]||(()=>{}))();
  if(b.dataset.s==="whatsapp")checkWhatsApp();
  if(b.dataset.s==="connect")loadConnections();
  if(b.dataset.s==="team")loadTeam();
  if(b.dataset.s==="queue"){loadPublishQueue();loadShareLinks();}
  if(b.dataset.s==="composer")renderComposerWorkspace();
  syncBottom(b.dataset.s);history.replaceState(null,"","#"+b.dataset.s);window.scrollTo({top:0});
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
      beStatus("Invite link ne backend address "+be+" lagaya hai. Login se pehle check kar lo ke yehi sahi server hai, password sirf apnay bharosay walay server par likho.");}
    else if(beEl&&beEl.value.replace(/\/+$/,"")!==be.replace(/\/+$/,""))
      beStatus("Invite link mein backend address "+be+" hai. Login se pehle check kar lo ke yehi sahi server hai, phir Library mein address badal kar login karo.");}
  history.replaceState(null,"","#team");
  toast(backend.token?"Invite bhar gaya hai, Team join karo dabao"
    :"Invite bhar gaya hai. Pehle Library mein apni email se backend login karo, phir yahan Team join karo dabao");
  return true;
}
window.addEventListener("hashchange",()=>{if(!applyInviteHash())openSection(location.hash.slice(1));});

function assigneeOf(p){const e=employees.find(x=>x.id===+assignees[p.id]);return e||null;}
function assigneeChip(p){const e=assigneeOf(p);return e?`<span class="assignee" title="Ye post ${esc(e.name)} ke paas hai">${esc(e.name)}</span>`:"";}
function setAssignee(postId,empId){
  const key=String(postId),want=empId&&employees.some(x=>x.id===+empId)?+empId:0;
  if(want)assignees[key]=want;else delete assignees[key];
  store.set("sm-assign",assignees);
}
function postHTML(p,selectable){
  /* Cycle 30 (759): 70,000 wala caption queue/dashboard mein poora
     nahi chapta, mobile sust ho jata tha. Poora Edit/Copy mein hai. */
  const effText=effectiveVariant(p); /* Cycle 32 (810): card wahi dikhata hai jo publish hogi */
  const shownText=charCount(effText)>600?sliceChars(effText,600)+"… (poora caption Edit ya Copy mein hai)":effText;
  const shownComment=p.comment&&charCount(p.comment)>300?sliceChars(p.comment,300)+"…":p.comment;
  return `<div class="item${selectable&&selectedPosts.has(p.id)?" selected":""}" data-post-id="${numId(p.id)}">${selectable?`<input type="checkbox" class="pick" aria-label="Post select karo" ${selectedPosts.has(p.id)?"checked":""} data-act="toggleSelect" data-ev="change" data-args='[${numId(p.id)},"$checked"]'>`:""}<span class="draghandle" draggable="true" title="Drag karke order badlo, ya upar neeche walay button istemal karo" aria-hidden="true">⠿</span><div class="main">
    <div class="meta"><span>${esc(p.platform)}${p.account?" — "+esc(p.account):""}</span>${p.workspace_id?`<span class="badge review">Team: ${esc(p.workspace_name||("workspace "+p.workspace_id))}</span>`:""}<span>${esc({post:"Post",reel:"Reel/Short",story:"Story",carousel:"Carousel",video:"Video",text:"Text"}[p.post_type]||"Post")}</span><span>${esc(p.date||"date nahi lagi")}${p.time?" "+esc(p.time):""}${p.timezone&&p.timezone!=="Asia/Karachi"?" ("+esc(p.timezone)+")":""}</span>${isOverduePost(p)?'<span class="badge due">Date guzar gayi</span>':""}${assigneeChip(p)}<span class="badge ${esc(p.status)}">${STATUS_LABEL[p.status]||esc(p.status)}</span></div>
    <div class="text">${esc(shownText)}</div>
    ${p.comment?`<div class="desc mt2">Pehla comment: ${esc(shownComment)}</div>`:""}
    ${p.recycle?`<div class="desc mt2">Har ${esc(p.recycle)} din baad dobara chalegi</div>`:""}
    ${(p.result_reach||p.result_saves||p.result_clicks)?`<div class="desc mt2">Result: reach ${Number(p.result_reach||0).toLocaleString("en")}, saves ${Number(p.result_saves||0).toLocaleString("en")}, clicks ${Number(p.result_clicks||0).toLocaleString("en")}</div>`:""}
    ${p.history&&p.history.length?`<details class="desc mt2"><summary>History (${p.history.length})</summary>${p.history.slice().reverse().map(h=>esc(h.at)+" — "+esc(h.what)).join("<br>")}</details>`:""}
    ${safeUrl(p.media)?`<div class="meta mt2">Media: <a href="${esc(safeUrl(p.media))}" target="_blank" rel="noopener noreferrer">${esc(p.media)}</a></div>`:""}
  </div><div class="acts">
    <button type="button" class="plain" aria-label="Queue mein upar karo" title="Upar" data-act="movePost" data-ev="click" data-args='[${numId(p.id)},-1]'>↑</button>
    <button type="button" class="plain" aria-label="Queue mein neeche karo" title="Neeche" data-act="movePost" data-ev="click" data-args='[${numId(p.id)},1]'>↓</button>
    <button type="button" class="plain" data-act="copyPost" data-ev="click" data-args='[${numId(p.id)}]'>Copy</button>
    <button type="button" class="plain" data-act="editPost" data-ev="click" data-args='[${numId(p.id)}]'>Edit</button>
    <button type="button" class="plain" data-fkey="post-status-${numId(p.id)}" data-act="cycleStatus" data-ev="click" data-args='[${numId(p.id)}]'>Status badlo</button>
    <button type="button" class="plain" aria-haspopup="menu" aria-expanded="false" data-act="toggleMore" data-ev="click" data-args='["$this",${numId(p.id)}]'>Aur</button>
    <div class="more-menu" role="menu" hidden>
      <button type="button" data-act="dupPost" data-ev="click" data-args='[${numId(p.id)}]'>Duplicate banao</button>
      <button type="button" data-act="recyclePost" data-ev="click" data-args='[${numId(p.id)}]'>Phir chalao</button>
      <button type="button" data-act="sendToEmployee" data-ev="click" data-args='[${numId(p.id)}]'>Employee ko WhatsApp par bhejo</button>
      <button type="button" data-act="editPostResult" data-ev="click" data-args='[${numId(p.id)}]'>Result likho (reach/saves/clicks)</button>
      <button type="button" data-act="sharePostLink" data-ev="click" data-args='[${numId(p.id)}]'>Client ko dikhao (share link)</button>
      <button type="button" data-act="movePost" data-ev="click" data-args='[${numId(p.id)},-1]'>Queue mein upar</button>
      <button type="button" data-act="movePost" data-ev="click" data-args='[${numId(p.id)},1]'>Queue mein neeche</button>
      <button type="button" class="danger" data-act="delPost" data-ev="click" data-args='[${numId(p.id)}]'>Delete karo</button>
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
    toast("Order badalne ke liye pehle Mera order wala sort laga diya hai, ab upar neeche karo");return false;}
  return true;}
function movePost(id,dir){
  if(!manualSortGate())return;
  const visible=manualOrder().filter(p=>lastVisiblePostIds.has(p.id));
  const list=visible.some(p=>p.id===id)?visible:manualOrder();
  const i=list.findIndex(p=>p.id===id);const j=i+dir;
  if(i<0||j<0||j>=list.length)return toast(dir<0?"Ye sab se upar hai":"Ye sab se neeche hai");
  const t=list[i];list[i]=list[j];list[j]=t;
  const saved=list===visible?saveVisibleOrder(list):saveOrder(list);
  const sortEl=document.getElementById("q-sort");if(sortEl)sortEl.value="manual";
  preserveFocus(()=>{renderPosts();renderDash();});
  if(saved)toast("Order badal gaya");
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
  renderPosts();renderDash();if(saved)toast("Order save ho gaya");
}
function renderDash(){
  const now=new Date();
  document.getElementById("dash-title").textContent="Aaj ka haal";
  const counts={draft:0,review:0,ready:0,posted:0};
  posts.forEach(p=>counts[p.status]=(counts[p.status]||0)+1);
  const due=dueCount();
  /* Cycle 23 (614): dashboard ki tareekh Karachi par hai */
  const dateStr=new Date(karachiDate()+"T12:00:00Z").toLocaleString("en",{weekday:"long",day:"numeric",month:"long",timeZone:"UTC"});
  document.getElementById("dash-sub").textContent=dateStr+" — "+(
    counts.ready?plural(counts.ready,"post ready hai","posts ready hain")+", bas publish karna hai.":
    posts.length?"Queue mein "+plural(posts.length,"post hai","posts hain")+" lekin ready koi nahi. Aik ko ready kar do.":
    "Queue khali hai. Pehli post likho, yahin se shuruaat hoti hai.");
  document.getElementById("dash-stats").innerHTML=`
    <div><div class="n">${counts.ready}</div><div class="l">${counts.ready===1?"Post ready hai":"Posts ready hain"}</div></div>
    <div class="${due?"hot":""}"><div class="n">${due}</div><div class="l">Follow-up due hai</div></div>
    <div><div class="n">${counts.draft}</div><div class="l">${counts.draft===1?"Draft baqi hai":"Drafts baqi hain"}</div></div>
    <div><div class="n">${counts.review}</div><div class="l">Review mein hain</div></div>
    <div class="${connections.some(c=>c.status==="reconnect_needed")?"hot":""}"><div class="n">${backend.token?connections.filter(c=>c.status==="connected").length:connectedAccountCount()}</div><div class="l">${backend.token?(connections.some(c=>c.status==="reconnect_needed")?"Accounts connected, kuch dobara connect mangtay hain":"Accounts connected hain"):"Accounts par nishaan laga hai"}</div></div>`;
  const next=posts.filter(p=>p.status!=="posted").sort((a,b)=>(postDueMs(a)-postDueMs(b))||(a.id-b.id)).slice(0,4); /* Cycle 18 (491) + Cycle 19 (518) */
  document.getElementById("dash-next").innerHTML=next.length?next.map(postHTML).join(""):
    '<div class="empty"><b>Koi post nahi hai.</b> Pehli post likho, do minute lagtay hain.<div class="emptyact"><button type="button" class="btn" data-act="openSection" data-ev="click" data-args=\'[\"composer\"]\'>Post likho</button></div></div>';
  const dueList=outreach.filter(isDue).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:a.id-b.id); /* Cycle 18 (491) */
  /* Cycle 31 (792): dashboard par pehlay 20 due, baqi outreach mein */
  document.getElementById("dash-due").innerHTML=dueList.length?dueList.slice(0,20).map(outreachHTML).join("")+(dueList.length>20?'<div class="empty">Aur '+(dueList.length-20)+' follow-up due hain, Outreach section mein sab hain.</div>':""):
    '<div class="empty"><b>Koi follow-up due nahi hai.</b> Teesray din wala hisaab yahin nazar ayega.</div>';
  renderChart("dash-chart");
  const recent=[...outreach].sort((a,b)=>{const ka=a.statusDate||a.date,kb=b.statusDate||b.date;return kb>ka?1:kb<ka?-1:b.id-a.id;}).slice(0,4); /* Cycle 18 (491) */
  document.getElementById("dash-outreach").innerHTML=recent.length?recent.map(outreachHTML).join(""):
    '<div class="empty"><b>Abhi koi brand add nahi hua.</b> Aaj jin brands ko DM bhejo, yahan likh do.<div class="emptyact"><button type="button" class="ghost" data-act="openSection" data-ev="click" data-args=\'[\"outreach\"]\'>Brand add karo</button></div></div>';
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
  if(!rows.length){el.innerHTML='<div class="empty"><b>Abhi koi number nahi hai.</b> Followers likho, chart yahin ban jayega.<div class="emptyact"><button type="button" class="ghost" data-act="openSection" data-ev="click" data-args=\'[\"analytics\"]\'>Number likho</button></div></div>';return;}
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
  el.innerHTML='<div class="chart" role="img" aria-label="Followers growth chart: '+rows.map((x,i)=>esc(x.platform)+" "+Number(x.followers).toLocaleString("en")+(growth[i]===null?", growth ke liye doosra record chahiye":", pichlay record se "+growth[i])).join(", ")+'">'+
    rows.map((x,i)=>'<div class="col"><span class="v">'+(growth[i]===null?"—":(growth[i]>0?"+":"")+Number(growth[i]).toLocaleString("en"))+'</span><i data-dyn="height:'+Math.max(3,Math.round(Math.abs(growth[i]||0)/max*88))+'px'+(growth[i]<0?';background:var(--color-danger)':'')+'"></i><span class="k">'+esc(x.platform)+(x.account?'<br>'+esc(x.account):'')+'<br>'+Number(x.followers).toLocaleString("en")+' followers</span></div>').join("")+"</div>"
    +'<p class="hintline">Bar pichlay record se farq hai, neeche kul followers likhay hain.</p>'
    +'<details class="chartdata"><summary>Chart ke number list mein dekho</summary><table><thead><tr><th>Platform</th><th>Followers</th><th>Growth</th><th>Tareekh</th></tr></thead><tbody>'
    +rows.map((x,i)=>'<tr><td>'+esc(x.platform)+'</td><td>'+Number(x.followers).toLocaleString("en")+'</td><td>'+(growth[i]===null?"—":growth[i])+'</td><td>'+esc(x.date||"")+'</td></tr>').join("")
    +'</tbody></table></details>';
}
const STATUS_ORDER={ready:0,review:1,draft:2,posted:3};
function dayLabel(ds,tz){
  if(!ds)return "Date nahi lagi";
  /* Cycle 22 (591): Aaj/Kal post ke timezone se hai, device se nahi */
  const t=todayInTz(tz||"Asia/Karachi");
  const tomorrow=addDaysISO(t,1); /* Cycle 33 (832) */
  if(ds===t)return "Aaj";if(ds===tomorrow)return "Kal";
  if(ds<t)return "Date guzar gayi";
  return new Date(ds+"T00:00:00").toLocaleDateString("en",{weekday:"long",day:"numeric",month:"long"});
}
function renderQueueChips(){
  const counts={draft:0,review:0,ready:0,posted:0};posts.forEach(p=>counts[p.status]++);
  const cur=document.getElementById("q-filter").value;
  const items=[["","Sab",posts.length],["ready","Ready",counts.ready],["review","Review",counts.review],["draft","Draft",counts.draft],["posted","Posted",counts.posted]];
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
  bar.innerHTML=n?`<span class="n">${plural(n,"post select hai","posts select hain")}${hiddenSel?", un mein se "+hiddenSel+" is filter mein nahi dikh rahe, action un par bhi lagega":""}</span>
    ${hiddenSel?'<button type="button" class="ghost small" data-act="pruneSelection" data-ev="click">Chhupe hue selection se hatao</button>':""}
    <button type="button" class="ghost small" data-act="bulkStatus" data-ev="click" data-args='["ready"]'>Ready karo</button>
    <button type="button" class="ghost small" data-act="bulkStatus" data-ev="click" data-args='["posted"]'>Posted karo</button>
    <button type="button" class="ghost small" data-act="bulkStatus" data-ev="click" data-args='["draft"]'>Draft karo</button>
    <button type="button" class="ghost small" data-act="bulkCopy" data-ev="click">Copy karo</button>
    <button type="button" class="ghost small" data-act="bulkDelete" data-ev="click">Delete karo</button>
    <button type="button" class="plain" data-act="clearSelect" data-ev="click">Selection saaf karo</button>`:"";
}
let queueShowLimit=200,queueShowSig="",queueDate=""; /* Cycle 33 (829) */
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
    wsSel.innerHTML='<option value="">Sab posts</option><option value="personal">Sirf meri posts</option>'+[...seen].map(([v,l])=>`<option value="${esc(v)}">Team: ${esc(l)}</option>`).join("");
    wsSel.value=[...wsSel.options].some(o=>o.value===cur)?cur:"";}
  // Cycle 10 (284): filter select ke dobara banne ke baad parho, warna
  // ghayab workspace ka purana filter khali list dikhata rehta tha
  const wf=(document.getElementById("q-workspace")||{}).value||"";
  const af=(document.getElementById("q-assignee")||{}).value||"";
  const dateBtn=document.getElementById("q-date-clear");
  dateBtn.hidden=!queueDate;
  dateBtn.textContent=queueDate?"تاریخ کا فلٹر ہٹائیں: "+queueDate:"";
  const queueSig=[q,f,pf,sort,wf,af,queueDate,recycleOnly].join("|");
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
  list=list.filter(p=>(!queueDate||p.date===queueDate)&&(!f||p.status===f)&&(!pf||p.platform===pf)&&(!recycleOnly||p.recycle)
    &&(!wf||(wf==="personal"?!p.workspace_id:String(p.workspace_id)===wf))
    &&(!af||(af==="none"?!assigneeOf(p):String(assignees[p.id])===af))
    &&(!q||postSearch35(p).includes(q)
      ||(qAccount&&searchFold(p.account||"").replace(/^@+/,"").includes(qAccount))));
  if(recycleOnly&&list.length)list=[...list];
  let shownList=list.slice(0,queueShowLimit); /* Cycle 33 (829): 5,000 card aik saath DOM mein nahi, mobile sust ho jata tha */
  let moreHtml=list.length>shownList.length?'<div class="empty">Pehli '+shownList.length+' posts dikh rahi hain, kul '+list.length+' hain.<div class="emptyact"><button type="button" class="ghost" data-act="showMorePosts" data-ev="click">Aur 200 dikhao</button></div></div>':"";
  if(!list.length){
    document.getElementById("posts").innerHTML=!posts.length?
      '<div class="empty"><b>Queue bilkul khali hai.</b> Pehli post likho, do minute lagtay hain.<div class="emptyact"><button type="button" class="btn" data-act="openSection" data-ev="click" data-args=\'[\"composer\"]\'>Post likho</button></div></div>':
      '<div class="empty"><b>Is search ya filter par kuch nahi mila.</b> Posts queue mein hain, bas ye filter tang hai.<div class="emptyact"><button type="button" class="ghost" data-act="clearQueueFilters" data-ev="click">Search aur filter saaf karo</button></div></div>';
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
    moreHtml=list.length>shownList.length?'<div class="empty">Pehli '+shownList.length+' posts dikh rahi hain, kul '+list.length+' hain.<div class="emptyact"><button type="button" class="ghost" data-act="showMorePosts" data-ev="click">Aur 200 dikhao</button></div></div>':"";
    let html="",lastKey=null;
    shownList.forEach(p=>{
      const key=groupKey(p); /* Cycle 19 (518) */
      if(key!==lastKey){lastKey=key;const n=list.filter(x=>(isOverduePost(x)?"past":(x.date||"none"))===key).length;
        html+=`<div class="daygroup">${esc(dayLabel(key==="past"?"2000-01-01":p.date,p.timezone))}<span>${plural(n,"post","posts")}${p.date&&key!=="past"?" — "+esc(p.date):""}</span></div>`;}
      html+=postHTML(p,true);
    });
    document.getElementById("posts").innerHTML=html+moreHtml;
  }else{
    document.getElementById("posts").innerHTML=shownList.map(p=>postHTML(p,true)).join("")+moreHtml; /* Cycle 33 (829) */
  }
  lastVisiblePostIds=new Set(shownList.map(p=>p.id)); /* Cycle 33 (829) */
  setCount("q-count",list.length+" / "+plural(posts.length,"post","posts")+" dikh rahe hain"+(recycleOnly?" — dobara chalne wali series. Rokna ho to kisi post ko edit karke recycle band karo, ya yahan dabao: ":""));if(recycleOnly){const qc=document.getElementById("q-count");const btn=document.createElement("button");btn.type="button";btn.className="plain";btn.textContent="Saari series roko";btn.onclick=stopAllRecycle;qc.appendChild(btn);}
  renderQueueChips();renderBulkBar();wireQueueDrag();
}
let dragPostId=null,recycleOnly=false;
function toggleRecycleOnly(){recycleOnly=!recycleOnly;const b=document.getElementById("q-recycle-btn");if(b)b.setAttribute("aria-pressed",String(recycleOnly));renderPosts();}
async function stopAllRecycle(){const n=posts.filter(p=>p.recycle).length;if(!n)return toast("Dobara chalne wali koi post nahi hai");if(!(await askConfirm(n+" posts ki dobara chalne wali series rok dein? Posts rahengi, sirf recycle band hoga.")))return;const snap=JSON.parse(JSON.stringify(posts));posts.forEach(p=>{if(p.recycle){p.recycle=0;addHistory(p,"Recycle series roki");}});if(!store.set("sm-posts",posts)){posts=snap;return;}renderPosts();renderDash();toast("Saari recycle series ruk gayin");}
function wireQueueDrag(){
  document.querySelectorAll("#posts .item[data-post-id]").forEach(item=>{
    const handle=item.querySelector(".draghandle");
    if(handle){
      handle.addEventListener("dragstart",e=>{dragPostId=+item.dataset.postId;item.classList.add("dragging");
        try{e.dataTransfer.setData("text/plain",String(dragPostId));e.dataTransfer.effectAllowed="move";}catch(err){}});
      handle.addEventListener("dragend",()=>{item.classList.remove("dragging");
        document.querySelectorAll("#posts .dragover").forEach(x=>x.classList.remove("dragover"));});
    }
    item.addEventListener("dragover",e=>{if(dragPostId===null)return;e.preventDefault();
      document.querySelectorAll("#posts .dragover").forEach(x=>x.classList.remove("dragover"));item.classList.add("dragover");});
    item.addEventListener("dragleave",()=>item.classList.remove("dragover"));
    item.addEventListener("drop",e=>{e.preventDefault();item.classList.remove("dragover");
      const id=dragPostId;dragPostId=null;if(id!==null)reorderPost(id,+item.dataset.postId);});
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
  el.textContent="Schedule ka waqt isi timezone mein samjha jayega. Ye tumhari pasand yaad rehti hai ("+tz+"), agli post par bhi yehi lagegi. Badalna ho to yahin se badlo.";
}
function resetComposerSettings(){
  // Post save ke baad agli post chup chaap purani setting mein na jaye:
  // qism, workspace aur file reset, timezone sirf yaad wali pasand par
  // wapis (hint mein saaf likha hai ke ye yaad rehti hai).
  document.getElementById("p-date").value="";document.getElementById("p-time").value="";
  document.getElementById("p-status").value="draft";document.getElementById("p-recycle").value="0";
  const asEl=document.getElementById("p-assignee");if(asEl)asEl.value="";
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
    workspace:v("p-workspace"),assignee:v("p-assignee"),recycle:v("p-recycle")||"0",
    cross:window.__crossSelection?window.__crossSelection():[]};
}
function draftHasContent(d){
  return !!(d&&((d.text||"").trim()||d.date||d.time||d.media||(d.comment||"").trim()
    ||(d.variantX||"").trim()||(d.variantLi||"").trim()||d.workspace||d.assignee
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
  set("p-assignee",employees.some(e=>String(e.id)===String(d.assignee))?String(d.assignee):"");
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
  toast(restored?"Edit cancel ho gaya, purana draft wapis lag gaya":"Edit cancel ho gaya");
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
  if(hint)hint.textContent=accounts.length>1
    ? plat+" ke "+accounts.length+" accounts hain, post chunay hue account par jayegi."
    : "Post is account par jayegi.";
}
function renderComposerWorkspace(){
  const sel=document.getElementById("p-workspace");if(!sel)return;
  const cur=sel.value;
  sel.innerHTML='<option value="">Sirf meri post (personal)</option>'+
    workspaces.map(w=>`<option value="${serverId(w.id)}">Team: ${esc(w.name)} (${esc(w.role)})</option>`).join("");
  if(cur&&![...sel.options].some(o=>o.value===cur)){
    const opt=document.createElement("option");opt.value=cur;
    opt.textContent="Team: workspace "+cur;sel.appendChild(opt);}
  sel.value=cur||"";
  const hint=document.getElementById("ws-hint");
  if(hint)hint.textContent=!backend.token
    ? "Team post ke liye pehle Library mein backend login karo. Baghair login post personal rahegi."
    : workspaces.length
      ? "Team chuno to post approval flow mein jayegi: editor review bhejta hai, admin/owner ready karta hai."
      : "Backend login hai lekin workspace load nahi hua, Team section kholo to load ho jayega.";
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
  if(!hasVisible(text))return fieldError("Pehle caption likho, khali post queue mein nahi jayegi.",textEl); /* Cycle 30 (753) */
  /* Cycle 36 (878): control/bidi harf local save ho kar reload par
     badal jata tha aur sync girata tha, yahin rukta hai */
  if(hasBadChars(text))return fieldError("Caption mein chhupay control harf hain jo platform nahi leta. Saada text paste karke dobara try karo.",textEl);
  if(charCount(text)>70000)return fieldError("Caption 70,000 characters se lamba hai, server par save nahi hoga. Chhota karo.",textEl); /* Cycle 28 (722) */
  /* Cycle 16 (431): apnay platform ki variant chhoti ho to lamba asal caption rukawat nahi */
  const ownVariant=preserveText(plat==="X (Twitter)"?document.getElementById("p-variant-x").value
    :(plat==="LinkedIn Profile"||plat==="LinkedIn Page")?document.getElementById("p-variant-li").value:""); /* Cycle 32 (796) */ /* Cycle 21 (560) */
  const effective=ownVariant||text;
  /* Cycle 29 (738): draft/review lambi ho sakti hai, jaisay
     backend/MCP/CSV mein hai; had ready/posted par hai. */
  if(["ready","posted"].includes(document.getElementById("p-status").value)&&charCount(effective)>lim)return fieldError(plat+" ki limit "+lim.toLocaleString("en")+" characters hai, caption "+(charCount(effective)-lim)+" zyada hai. Chhota karo, platform badlo, ya draft rakho.",textEl);
  const mediaEl=document.getElementById("p-media");
  if(mediaEl.value.trim()&&!safeUrl(mediaEl.value.trim())&&!dataMediaOk(mediaEl.value.trim()))return fieldError("Media link http ya https se shuru hona chahiye, ya phone wali photo/video sahi shakl mein ho. Kharab ya bohat bari file save nahi hogi.",mediaEl); /* Cycle 23 (617) */
  /* Cycle 22 (573): 500 se lamba media link server sync gira deta tha */
  if(safeUrl(mediaEl.value.trim()).length>500)return fieldError("Media link 500 characters ke andar rakho, lamba link server par save nahi hoga.",mediaEl); /* Cycle 28 (725): asal href ki lambai hai */
  const commentEl=document.getElementById("p-comment");
  /* Cycle 31 (773): na-dikhne wala comment/variant yahin rukta hai,
     warna team save/sync server par girta tha */
  if(commentEl.value.trim()&&!hasVisible(commentEl.value))
    return fieldError("Pehla comment mein dikhne wala text likho, ya khali chor do.",commentEl);
  if(hasBadChars(commentEl.value)) /* Cycle 36 (878) */
    return fieldError("Pehle comment mein chhupay control harf hain. Saada text paste karo.",commentEl);
  for(const vid of ["p-variant-x","p-variant-li"]){
    const vel=document.getElementById(vid);
    if(vel.value.trim()&&!hasVisible(vel.value))
      return fieldError("Variant mein dikhne wala text likho, ya khali chor do.",vel);
    if(hasBadChars(vel.value)) /* Cycle 36 (878) */
      return fieldError("Variant mein chhupay control harf hain. Saada text paste karo.",vel);
  }
  /* Cycle 23 (618): pehle comment ki had platform wali hai, har jagah 2,200 nahi */
  /* Cycle 34 (845): draft/review mein bhi comment 5,000 se lamba
     save nahi hota, warna poora sync server par girta tha */
  if(charCount(preserveText(commentEl.value))>5000)return fieldError("Pehla comment 5,000 characters se lamba hai, server par save nahi hoga. Chhota karo.",commentEl);
  const commentLim=Math.min(5000,LIMITS[plat]||5000);
  if(["ready","posted"].includes(document.getElementById("p-status").value)&&charCount(preserveText(commentEl.value))>commentLim /* Cycle 32 (796) */)return fieldError("Pehla comment "+commentLim.toLocaleString("en")+" characters se zyada hai, "+plat+" par kat jayega. Chhota karo ya draft rakho.",commentEl); /* Cycle 29 (738) */
  const statusVal=document.getElementById("p-status").value,dateVal=document.getElementById("p-date").value;
  const timeVal=document.getElementById("p-time").value;
  if(statusVal==="ready"&&!dateVal)return fieldError("Ready post ki date lazmi hai, warna schedule kab chalega?",document.getElementById("p-date"));
  if(statusVal==="posted"&&dateVal&&dateVal>todayInTz((document.getElementById("p-tz")||{}).value))return fieldError("Posted post ki date mustaqbil ki nahi ho sakti. Schedule karna hai to Ready rakho.",document.getElementById("p-date")); /* Cycle 13 (352) + 15 (399) */
  if(statusVal==="posted"&&dateVal&&timeVal&&validDate(dateVal)&&validTime(timeVal)
    &&postDueMs({date:dateVal,time:timeVal,timezone:(document.getElementById("p-tz")||{}).value||"Asia/Karachi"})>Date.now())
    return fieldError("Posted post ka waqt mustaqbil ka nahi ho sakta. Schedule karna hai to Ready rakho.",document.getElementById("p-time")); /* Cycle 27 (692) */
  /* Cycle 25 (660): guzra waqt Ready karne par post foran due hoti
     hai, calendar ki tarah yahan bhi pehle poochha jata hai */
  if(statusVal==="ready"&&dateVal&&validDate(dateVal)
    &&postDueMs({date:dateVal,time:timeVal,timezone:(document.getElementById("p-tz")||{}).value||"Asia/Karachi"})<=Date.now()
    &&!(await askConfirm("Ye waqt guzar chuka hai. Ready karne par post foran due ho jayegi. Phir bhi Ready kar dein?")))return;
  if(dateVal&&!validDate(dateVal))return fieldError("Date sahi nahi hai.",document.getElementById("p-date"));
  if(timeVal&&!validTime(timeVal))return fieldError("Time sahi nahi hai, ghanta 00-23 aur minute 00-59 rakho.",document.getElementById("p-time"));
  fieldError("");
  // Cycle 35 (872): 5,000 par nayi post nahi banti, reload par
  // kat jati thi; purani edit hoti rehti hai
  if(posts.length>=5000&&!(editId&&posts.some(x=>x.id===editId)))
    return fieldError("Queue 5,000 posts ki had par hai, pehle kuch purani posts hatao.",textEl);
  const accountVal=document.getElementById("p-account").value||defaultAccountFor(plat);
  /* Cycle 30 (756): wahi caption doosray account par duplicate nahi hai */
  if(!editId&&posts.some(x=>x.text===text&&x.platform===plat&&sameAccount(x.account,accountVal))&&!(await askConfirm("Yehi caption is account par pehle se queue mein hai. Phir bhi add kar dein?")))return;
  const wsVal=document.getElementById("p-workspace").value;
  const wsId=wsVal?+wsVal:null;
  const wsObj=workspaces.find(w=>w.id===wsId);
  const editingPost=editId?posts.find(x=>x.id===editId):null;
  const vx=preserveText(document.getElementById("p-variant-x").value),vl=preserveText(document.getElementById("p-variant-li").value); /* Cycle 32 (796) */
  /* Cycle 15 (404): X/LinkedIn variant limit se lambi ho to yahin
     saaf mana hai, warna poora sync server par girta tha */
  if(charCount(vx)>280)return fieldError("X wali shakl 280 characters se lambi hai, chhoti karo.",document.getElementById("p-variant-x"));
  if(charCount(vl)>3000)return fieldError("LinkedIn wali shakl 3,000 characters se lambi hai, chhoti karo.",document.getElementById("p-variant-li"));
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
  const assigneeVal=(document.getElementById("p-assignee")||{}).value||"";
  const data={platform:plat,account:accountVal,date:dateVal,time:timeVal,status:statusVal,
    text:text,media:dataMediaOk(mediaEl.value.trim())?mediaEl.value.trim():safeUrl(mediaEl.value.trim()), /* Cycle 37 (904): link asal href shakl mein save hota hai, phone photo waisi hi */comment:preserveText(commentEl.value), /* Cycle 32 (796) */recycle:+document.getElementById("p-recycle").value,
    workspace_id:wsId,workspace_name:wsObj?wsObj.name:"",variants:variants,post_type:(document.getElementById("p-type")||{}).value||"post",timezone:(document.getElementById("p-tz")||{}).value||"Asia/Karachi",
    history:editingPost&&Array.isArray(editingPost.history)?editingPost.history.slice():[]};
  addHistory(data,editId?"Post edit hui":"Post bani ("+STATUS_LABEL[statusVal]+")");
  if(data.status==="posted"&&!data.date)data.date=todayInTz(data.timezone); /* Cycle 20 (534) */
  // Team post: server par jati hai, approval rule wahi lagta hai (issue 50)
  if(wsId||(editingPost&&editingPost.server_id)){
    /* Cycle 15 (405): phone wali photo server par nahi jati, team
       post ke liye link lazmi hai, ye pehle saaf batao */
    if(/^data:/.test(data.media))return fieldError("Phone se lagi photo sirf is browser mein rehti hai. Team post ke liye media ka https link do.",mediaEl);
    if(!backend.token)return fieldError("Team post ke liye backend login lazmi hai. Library mein login karo, ya post personal rakho.",document.getElementById("p-workspace"));
    if(wsObj&&wsObj.role==="viewer")return fieldError("Viewer post nahi bana sakta. Admin se role badalwao.",document.getElementById("p-workspace"));
    if(wsObj&&wsObj.role==="editor"&&["ready","posted"].includes(data.status))
      return fieldError("Editor post ko review mein bhej sakta hai. Ready admin ya owner karega, status Review kar do.",document.getElementById("p-status"));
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
      setAssignee(localPost.id,assigneeVal);
      if(!store.set("sm-posts",posts)){
        // Cycle 10 (286): server par save ho chuki post dobara dabane
        // par nayi nahi banti. Edit mode usi server post par rehta hai,
        // dobara save PUT hoga, duplicate POST nahi.
        editId=localPost.id;document.getElementById("cancel-edit").hidden=false;
        btn.textContent="Post update karo";btn.disabled=false;
        toast("Post server par save ho gayi, browser mein save nahi hui. Dobara dabao ge to yehi post update hogi, nayi nahi banegi");
        return;}
      const teamStash=preEditDraft;resetEditUI();
      const teamRestored=restoreStashOrClear(teamStash);
      renderPosts();renderDash();
      toast((wsId?"Team post save ho gayi ("+STATUS_LABEL[data.status]+")":"Post personal ho gayi")
        +(teamRestored?". Purana draft wapis lag gaya":""));
    }catch(e){fieldError("Team post save nahi hui: "+e.message);}
    btn.disabled=false;
    return;
  }
  const snapshot=JSON.parse(JSON.stringify(posts)),prevEdit=editId,stash=preEditDraft;
  const wasPosted=editId?(posts.find(x=>x.id===editId)||{}).status==="posted":false;
  let msg,savedId;
  if(editId){const cur=posts.find(x=>x.id===editId);
    if(cur){Object.assign(cur,data);savedId=cur.id;msg="Post update ho gayi";}else{const np=Object.assign({id:uid(),order:nextOrder()},data);posts.push(np);savedId=np.id;msg="Wo post ab queue mein nahi thi, nayi ban gayi hai";}}
  else{const np=Object.assign({id:uid(),order:nextOrder()},data);posts.push(np);savedId=np.id;msg="Queue mein aa gayi";}
  if(!editId&&window.__crossPost){const cr=window.__crossPost(data,assigneeVal);if(cr)msg=msg+" + "+cr;}
  if(data.status==="posted"&&data.recycle&&!wasPosted){
    /* Cycle 23 (619): agli copy aaj se ginni jati hai, purani date se nahi */
    const target=addDaysISO(todayInTz(data.timezone),data.recycle); /* Cycle 33 (832) */
    if(target&&posts.length<5000 /* Cycle 37 (910): recycle copy bhi had mein hai */
        &&!posts.some(x=>x.status==="draft"&&x.platform===data.platform&&x.text===data.text&&x.date===target&&sameAccount(x.account,data.account))) /* Cycle 30 (756) */
      posts.push(Object.assign(clonePost(data),{id:uid(),order:nextOrder(),status:"draft",date:target}));
    else if(target&&posts.length>=5000)msg=msg+". Queue 5,000 ki had par hai, dobara wali copy nahi bani";
  }
  if(!store.set("sm-posts",posts)){posts=snapshot;editId=prevEdit;renderPosts();renderDash();return;}
  setAssignee(savedId,assigneeVal);
  resetEditUI();
  const restoredDraft=restoreStashOrClear(stash);
  renderPosts();renderDash();
  toast(msg+(restoredDraft?". Purana draft wapis lag gaya":""));
}
async function editPost(id){
  const p=posts.find(x=>x.id===id);if(!p)return toast("Ye post ab nahi mili");
  const curText=document.getElementById("p-text").value;
  if(editId&&editId!==id&&curText.trim()&&!(await askConfirm("Aik post ki edit chal rahi hai, wo chor kar ye wali khol dein?")))return;
  if(!editId)preEditDraft=collectComposerDraft();
  editId=id;document.getElementById("cancel-edit").hidden=false;
  document.getElementById("add-post-btn").textContent="Post update karo";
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
  const asEl2=document.getElementById("p-assignee");if(asEl2)asEl2.value=assigneeOf(p)?String(assigneeOf(p).id):"";
  if(document.getElementById("p-type"))document.getElementById("p-type").value=p.post_type||"post";
  if(document.getElementById("p-tz")&&p.timezone)document.getElementById("p-tz").value=p.timezone;
  document.getElementById("p-variant-x").value=(p.variants&&p.variants["X (Twitter)"])||"";
  document.getElementById("p-variant-li").value=(p.variants&&(p.variants["LinkedIn Profile"]||p.variants["LinkedIn Page"]))||""; /* Cycle 21 (560) */
  if(window.__clearCrossSelection)window.__clearCrossSelection();
  renderPlatformChips();paintTzHint();
  document.querySelector('[data-s="composer"]').click();updateCount();renderPreview();
  document.getElementById("p-text").focus();
}
function dupPost(id){const p=posts.find(x=>x.id===id);if(!p)return toast("Ye post ab nahi mili");
  if(posts.length>=5000)return toast("Queue 5,000 posts ki had par hai, pehle kuch purani posts hatao"); /* Cycle 35 (872) */
  posts.push(Object.assign(clonePost(p),{id:uid(),order:nextOrder(),status:"draft",server_id:null,workspace_id:null,workspace_name:""}));
  if(!store.set("sm-posts",posts)){posts.pop();return;}
  renderPosts();renderDash();toast("Copy ban gayi, draft mein hai");}
function copyPost(id){const p=posts.find(x=>x.id===id);if(!p)return toast("Ye post ab nahi mili");const own=effectiveVariant(p);copyText(own+ /* Cycle 19 (501) */ /* Cycle 14 (382): apnay platform ki variant copy hoti hai */(p.comment?"\n\nPehla comment: "+p.comment:""),"Caption copy ho gaya");}
async function editPostResult(id){
  const p=posts.find(x=>x.id===id);if(!p)return toast("Ye post ab nahi mili");
  const askNum=async(label,cur)=>{
    const v=await askPrompt(label+" (khali chor do to purana rahega)",cur?String(cur):"");
    if(v===null)return null;
    if(v.trim()==="")return cur||0;
    if(!/^\d+$/.test(v.trim()))return -1;
    return +v.trim();
  };
  const reach=await askNum("Reach kitni ayi",p.result_reach);if(reach===null)return;
  const saves=await askNum("Saves kitne aye",p.result_saves);if(saves===null)return;
  const clicks=await askNum("Clicks kitne aye",p.result_clicks);if(clicks===null)return;
  if(reach<0||saves<0||clicks<0)return toast("Number poora likho, 0 ya zyada");
  if(reach>1000000000000||saves>1000000000000||clicks>1000000000000)
    return toast("Number bohat bara hai, dobara check karo");
  // Cycle 9 (270): team post ka result sirf yahan save hota tha, server
  // par jata hi nahi tha aur pull par ur jata tha
  if(p.workspace_id&&p.server_id){
    if(!backend.token)return toast("Team post ka result likhne ke liye backend login karo");
    const teamHist=[...(Array.isArray(p.history)?p.history:[]),
      {at:karachiDate(),what:"Result likha: reach "+reach+", saves "+saves+", clicks "+clicks}].slice(-30);
    try{await beFetch("/api/posts/"+p.server_id,{method:"PUT",
      body:JSON.stringify({result_reach:reach,result_saves:saves,result_clicks:clicks,
        history:JSON.stringify(teamHist)})}); /* Cycle 20 (540): history bhi server jati hai */
      p.history=teamHist;}
    catch(e){return toast("Result server par save nahi hua: "+e.message);}
  }
  const before={r:p.result_reach,s:p.result_saves,c:p.result_clicks};
  p.result_reach=reach;p.result_saves=saves;p.result_clicks=clicks;
  if(!(p.workspace_id&&p.server_id))addHistory(p,"Result likha: reach "+reach+", saves "+saves+", clicks "+clicks);
  if(!store.set("sm-posts",posts)){
    /* Cycle 20 (540): team post server par badal chuki hai, local
       purana number wapis lagana jhoot hai. Personal par wapis lagta hai. */
    if(!(p.workspace_id&&p.server_id)){p.result_reach=before.r;p.result_saves=before.s;p.result_clicks=before.c;}
    renderPosts();renderDash();return;}
  renderPosts();renderDash();toast("Result save ho gaya");
}
async function sharePostLink(id){
  const p=posts.find(x=>x.id===id);if(!p)return toast("Ye post ab nahi mili");
  const serverId=p.server_id||(p.workspace_id?p.id:null);
  if(!backend.token||!serverId)
    return toast("Share link ke liye pehle Library se backend login karke data server par bhejo, phir link bane ga");
  try{
    const d=await beFetch("/api/posts/"+serverId+"/share",{method:"POST",body:"{}"});
    const link=location.origin+location.pathname+"?share="+encodeURIComponent(d.token)
      +"&be="+encodeURIComponent(backend.url);
    copyText(link,"Share link copy ho gaya. Ye "+String(d.expires_at||"").slice(0,10)+" tak chalega, client comment ya approve kar sakta hai");
    loadShareLinks();
  }catch(e){toast("Share link nahi bana: "+e.message);}
}
let shareNewsCount=0;
async function loadShareLinks(){
  const el=document.getElementById("share-links-list");if(!el)return;
  if(!backend.token){
    el.innerHTML='<div class="empty"><b>Backend login nahi hai.</b> Share link backend se banta hai. Library se login karo, phir banaye hue links aur client ke jawab yahan ayenge.</div>';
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
    const decLabel={approve:"Client ne approve kiya",changes:"Client ne badalna kaha",comment:"Client ka comment"};
    el.innerHTML=enriched.length?enriched.map(({r,comments,count,fresh})=>{
      const expired=(()=>{if(!r.expires_at)return false;const raw=String(r.expires_at).trim();const exp=new Date(raw.replace(" ","T")+(/Z$|[+-]\d{2}:?\d{2}$/.test(raw)?"":"Z"));return !isNaN(exp)&&exp<=new Date();})(); /* Cycle 21 (565) */
      const revoked=!!(r.revoked_at||r.revoked||r.status==="revoked");
      const state=revoked?"Revoke ho gaya":expired?"Expire ho gaya":"Chal raha hai";
      const link=r.url||(r.token?location.origin+location.pathname+"?share="+encodeURIComponent(r.token)+"&be="+encodeURIComponent(backend.url):"");
      const latest=comments&&comments.length?comments[comments.length-1]:null;
      return `<div class="item"><div class="main">
        <div class="meta"><span>${esc((r.post&&r.post.platform)||r.platform||"Post")}${((r.post&&r.post.account)||r.account)?" — "+esc((r.post&&r.post.account)||r.account):""}</span>
        <span class="badge ${revoked||expired?"closed":"posted"}">${state}</span>
        ${r.expires_at?`<span>Expire: ${esc(String(r.expires_at).slice(0,10))}</span>`:""}
        <span>${plural(count,"client jawab","client jawab")}${fresh?", "+fresh+" naya":""}</span></div>
        <div class="text">${esc(sliceChars(String((r.post&&r.post.text)||r.text||r.post_text||""),160))}</div>
        ${latest?`<div class="desc mt2"><b>${esc(decLabel[latest.decision]||"Client ka jawab")}</b>${latest.name?" — "+esc(latest.name):""}${latest.body?": "+esc(latest.body):""}</div>`:""}
        ${comments&&comments.length>1?`<details class="desc mt2"><summary>Saaray jawab (${comments.length})</summary>${comments.map(c=>esc(decLabel[c.decision]||c.decision||"Jawab")+(c.name?" — "+esc(c.name):"")+(c.body?": "+esc(c.body):"")).join("<br>")}</details>`:""}
        ${comments===null?'<div class="desc mt2">Client ke jawab load nahi hue, Dobara load karo dabao.</div>':""}
      </div><div class="acts">
        ${link&&!revoked&&!expired?`<button type="button" class="plain" data-act="copyText" data-ev="click" data-args='["${escArg(link)}","Share link copy ho gaya"]'>Link copy karo</button>`:""}
        ${!revoked&&r.id?`<button type="button" class="plain" data-act="revokeShareLink" data-ev="click" data-args='[${serverId(r.id)},"$this"]'>Revoke karo</button>`:""}
      </div></div>`;}).join("")
      :'<div class="empty"><b>Abhi koi share link nahi bana.</b> Kisi post ke Aur menu se "Client ko dikhao" dabao, link yahan aa jayega aur client ka jawab bhi yahin dikhega.</div>';
    renderNavCounts();
  }catch(e){
    el.innerHTML='<div class="empty"><b>Share links ki list backend se nahi ayi.</b> '+esc(e.message)
      +' Link banana phir bhi chalta hai, list aur client jawab backend update ke baad yahan ayenge.'
      +'<div class="emptyact"><button type="button" class="ghost" data-act="loadShareLinks" data-ev="click">Dobara load karo</button></div></div>';
  }
}
async function revokeShareLink(id,btn){
  if(!(await askConfirm("Ye share link band kar dein? Client phir post nahi dekh sakay ga.")))return;
  return withBusy(btn,async()=>{
    try{
      await beFetch("/api/share/"+id,{method:"DELETE"}); /* Cycle 20 (525): asal revoke rasta yehi hai */
      toast("Share link revoke ho gaya");await loadShareLinks();
    }catch(e){toast("Revoke nahi hua: "+e.message);}
  });
}
function copyAllPlatforms(){
  const t=document.getElementById("p-text").value;if(!hasVisible(t))return toast("Pehle caption likho"); /* Cycle 32 (798) */
  const box=document.getElementById("copy-options");
  const copyVariants={"X (Twitter)":preserveText(document.getElementById("p-variant-x").value),
    "LinkedIn Profile":preserveText(document.getElementById("p-variant-li").value),
    "LinkedIn Page":preserveText(document.getElementById("p-variant-li").value)};
  box.innerHTML=Object.keys(LIMITS).map(k=>{
    const cut=charCount(copyVariants[k]||t)>LIMITS[k]; /* Cycle 32 (798) */ /* Cycle 21 (566) */
    const cmCut=charCount(preserveText(document.getElementById("p-comment").value))>Math.min(5000,LIMITS[k]); /* Cycle 32 (798) */ /* Cycle 28 (723) */
    return `<label class="copy-pick-row"><input type="checkbox" class="copy-pick" value="${esc(k)}" checked> ${esc(k)} <span class="meta-text">${LIMITS[k]} chars${cut?", caption katega":""}${cmCut?", pehla comment katega":""}</span></label>`;}).join("");
  box.querySelectorAll(".copy-pick").forEach(c=>c.addEventListener("change",paintCopyPreview));
  paintCopyPreview();
  document.getElementById("copy-dialog").showModal();
}
function copySelectedText(){
  const t=document.getElementById("p-text").value; /* Cycle 32 (798) */
  const cm=preserveText(document.getElementById("p-comment").value);
  const variants={"X (Twitter)":preserveText(document.getElementById("p-variant-x").value),
    "LinkedIn Profile":preserveText(document.getElementById("p-variant-li").value),
    "LinkedIn Page":preserveText(document.getElementById("p-variant-li").value)}; /* Cycle 21 (560) */
  const picks=[...document.querySelectorAll(".copy-pick:checked")].map(c=>c.value);
  /* Cycle 20 (537): share text mein koi comment nahi chhapta */
  return picks.map(k=>`--- ${k} (${LIMITS[k]} chars) ---\n${sliceChars(variants[k]||t,LIMITS[k]) /* Cycle 32 (798) */}${cm?"\n\nPehla comment: "+sliceChars(cm,Math.min(5000,LIMITS[k])):""}`).join("\n\n"); /* Cycle 28 (723) */
}
function paintCopyPreview(){document.getElementById("copy-preview").value=copySelectedText();}
function doCopySelected(){
  const out=copySelectedText();
  if(!out)return toast("Kam az kam aik platform chuno");
  document.getElementById("copy-dialog").close();
  copyText(out,"Chunay hue platforms ke liye copy ho gaya");
}
function hookHelp(){
  // Issue 146: tool ke andar pehli line ki madad, koi jhoota AI dawa nahi,
  // caption ke apnay alfaaz se teen saaf option bante hain
  const el=document.getElementById("p-text"),t=el.value.trim();
  if(!t)return toast("Pehle caption likho, phir pehli line behtar karte hain");
  const firstFull=t.split("\n")[0].replace(/[.?!…]+$/,"");
  const first=sliceChars(firstFull,120); /* Cycle 30 (767): lambi pehli line poora button nahi banti */
  const rest=t.split("\n").slice(1).join("\n");
  const firstParts=charParts(first);
  const lowerFirst=firstParts.length?firstParts[0].toLowerCase()+firstParts.slice(1).join(""):first;
  const options=[first+".", "Ruko, "+lowerFirst+".",
    first+", ye raha asal tareeqa."];
  const panel=document.getElementById("hook-panel");
  panel.innerHTML=options.map((o,i)=>`<button type="button" class="chipbtn" data-i="${i}">${esc(o)}</button>`).join("");
  panel.querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>{
    el.value=options[+b.dataset.i]+(rest?"\n"+rest:"");
    el.dispatchEvent(new Event("input"));panel.innerHTML="";el.focus();
    toast("Pehli line lag gayi, apne alfaaz mein theek kar lena");}));
}
async function cycleStatus(id){const p=posts.find(x=>x.id===id);if(!p)return toast("Ye post ab nahi mili");
  const next=p.status==="draft"?"review":p.status==="review"?"ready":p.status==="ready"?"posted":"draft";
  if(p.status==="posted"&&!(await askConfirm("Ye post posted hai. Wapis draft kar dein? Dobara wali copy ka hisaab waisa hi rahega.")))return;
  if(next==="ready"&&!p.date)return toast("Ready karne se pehle date lagao, Edit mein ja kar date do");
  if(["ready","posted"].includes(next)&&charCount(effectiveVariant(p))>(LIMITS[p.platform]||70000))return toast("Caption "+p.platform+" ki limit se lamba hai, Edit mein chhota karo ya variant likho, phir "+STATUS_LABEL[next]+" karo"); /* Cycle 29 (740) */
  if(["ready","posted"].includes(next)&&charCount(p.comment||"")>Math.min(5000,LIMITS[p.platform]||5000))return toast("Pehla comment "+p.platform+" ki had se lamba hai, Edit mein chhota karo phir "+STATUS_LABEL[next]+" karo"); /* Cycle 28 (722) */
  if(next==="ready"&&postDueMs(p)<=Date.now()&&!(await askConfirm("Is post ka waqt guzar chuka hai. Ready karne par ye foran due ho jayegi. Phir bhi Ready kar dein?")))return; /* Cycle 25 (660) */
  if(next==="posted"&&p.date&&p.date>todayInTz(p.timezone))return toast("Ye post mustaqbil ki hai, posted nahi ho sakti. Date anay par posted karo"); /* Cycle 15 (399) */
  if(next==="posted"&&p.date&&p.time&&postDueMs(p)>Date.now())return toast("Is post ka waqt abhi nahi aya, posted nahi ho sakti. Waqt anay par posted karo"); /* Cycle 27 (692) */
  if(p.workspace_id&&p.server_id){
    if(!backend.token)return toast("Team post ka status badalne ke liye backend login karo");
    try{
      /* Cycle 22 (576): posted honay par date server ko bhi jati hai */
      await beFetch("/api/posts/"+p.server_id,{method:"PUT",body:JSON.stringify(next==="posted"&&!p.date?{status:next,date:todayInTz(p.timezone)}:{status:next})});
    }catch(e){return toast(e.message);}
    const prevStatus=p.status;
    p.status=next;addHistory(p,"Status "+STATUS_LABEL[prevStatus]+" se "+STATUS_LABEL[next]);
    if(next==="posted"&&!p.date)p.date=todayInTz(p.timezone); /* Cycle 20 (534) */
    if(!store.set("sm-posts",posts))return;
    preserveFocus(()=>{renderPosts();renderDash();});loadPublishQueue();
    return toast("Team post: "+STATUS_LABEL[next]+(next==="ready"?" — approve ho gayi":""),async()=>{
      try{await beFetch("/api/posts/"+p.server_id,{method:"PUT",body:JSON.stringify({status:prevStatus})});
        p.status=prevStatus;store.set("sm-posts",posts);renderPosts();renderDash();loadPublishQueue();}
      catch(e){toast("Undo nahi hua: "+e.message);}});
  }
  const before=JSON.parse(JSON.stringify(p)),prevStatus=p.status;let recycleCopyId=null;
  p.status=next;addHistory(p,"Status "+STATUS_LABEL[prevStatus]+" se "+STATUS_LABEL[next]);let note="";
  if(next==="posted"){
    if(!p.date)p.date=todayInTz(p.timezone); /* Cycle 20 (534) */
    if(p.recycle){const target=addDaysISO(todayInTz(p.timezone),+p.recycle); /* Cycle 33 (832) */
      if(!target)note=". Dobara wali copy ki tareekh had se bahar hai, copy nahi bani";
      else if(posts.length>=5000)note=". Queue 5,000 ki had par hai, dobara wali copy nahi bani"; /* Cycle 37 (910) */
      else if(posts.some(x=>x.id!==p.id&&x.status==="draft"&&x.platform===p.platform&&x.text===p.text&&x.date===target&&sameAccount(x.account,p.account) /* Cycle 30 (756) */))
        note=". Dobara wali copy "+target+" ke draft mein pehle se hai";
      else{const copy=Object.assign(clonePost(p),{id:uid(),order:nextOrder(),status:"draft",date:target,server_id:null,workspace_id:null,workspace_name:""});
        recycleCopyId=copy.id;posts.push(copy);
        note=". Dobara wali copy "+target+" ke draft mein lag gayi";}}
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
function recyclePost(id){const p=posts.find(x=>x.id===id);if(!p)return toast("Ye post ab nahi mili");
  if(posts.length>=5000)return toast("Queue 5,000 posts ki had par hai, pehle kuch purani posts hatao"); /* Cycle 35 (872) */
  const days=+p.recycle||14;
  /* Cycle 22 (588): copy ki tareekh post ke timezone ki aaj se hai */
  const target=addDaysISO(todayInTz(p.timezone),days); /* Cycle 33 (832) */
  if(!target)return toast("Copy ki tareekh had se bahar hai, copy nahi bani");
  if(posts.some(x=>x.id!==p.id&&x.status==="draft"&&x.platform===p.platform&&x.text===p.text&&x.date===target&&sameAccount(x.account,p.account) /* Cycle 30 (756) */))
    return toast("Yehi copy "+target+" ke draft mein pehle se hai, dobara nahi banayi");
  posts.push(Object.assign(clonePost(p),{id:uid(),order:nextOrder(),status:"draft",date:target,server_id:null,workspace_id:null,workspace_name:""}));
  if(!store.set("sm-posts",posts)){posts.pop();return;}
  renderPosts();renderDash();
  toast("Phir chalane wali copy "+target+" ke draft mein hai");}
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
  toast(plat+" ka acha waqt lag gaya ("+(((document.getElementById("p-tz")||{}).value)||"Asia/Karachi")+")");}
function updateBulkCount(){
  const el=document.getElementById("bulk-text"),out=document.getElementById("bulk-count");
  if(!el||!out)return;
  const n=el.value.split("\n").filter(x=>hasVisible(x)).length; /* Cycle 32 (814) */
  out.textContent=n?plural(n,"line","lines")+", har line aik post":"";
}
function bulkAdd(){
  const ta=document.getElementById("bulk-text");
  const rawLines=ta.value.split("\n");
  const entries=rawLines.map((raw,i)=>({lineNo:i+1,raw:raw,line:raw.trim()})).filter(e=>e.line);
  if(!entries.length)return toast("Pehle posts likho, har line aik post");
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
    if(!hasVisible(text)){skipped.push({e:e,why:"caption mein dikhne wala text nahi hai"});return;} /* Cycle 32 (814) */
    if(hasBadChars(text)){skipped.push({e:e,why:"caption mein chhupay control harf hain, saada text paste karo"});return;} /* Cycle 36 (878) */
    if(date&&!validDate(date)){skipped.push({e:e,why:"date sahi nahi hai"});return;}
    if(platformRaw!==null){
      const resolved=resolvePlatform(platformRaw);
      if(!resolved){skipped.push({e:e,why:"platform samajh nahi aya ("+platformRaw+")"});return;}
      plat=resolved;
      if(["linkedin","facebook"].includes(platformRaw.trim().toLowerCase()))
        notes.push("Line "+e.lineNo+": \""+platformRaw+"\" se "+plat+" samjha hai. Page chahiye to \""+plat.replace("Profile","Page")+"\" likho.");
    }
    if(posts.length>=5000){skipped.push({e:e,why:"queue 5,000 posts ki had par hai, pehle kuch posts hatao"});return;} /* Cycle 34 (844) */
    const bulkAccount=defaultAccountFor(plat);
    if(seen.has(bulkKey(plat,date,bulkAccount,text))){skipped.push({e:e,why:"duplicate hai, yehi caption "+plat+" par isi date aur account par pehle se hai"});return;}
    /* Cycle 24 (648): guzri date, ya aaj ka guzra best time, ready
       nahi banta. Post draft rehti hai taake foran overdue na ho. */
    const bulkPast=!!date&&(date<today||(date===today&&(bulkTime||BEST[plat]||"")<=(nowParts0.hour+":"+nowParts0.minute))); /* Cycle 38 (934) */ /* Cycle 34 (844) */
    /* Cycle 29 (739): draft banne wali lambi line skip nahi hoti,
       sirf ready banne wali par platform had hai. */
    if(charCount(text)>70000||(date&&!bulkPast&&charCount(text)>LIMITS[plat])){skipped.push({e:e,why:plat+" ki limit "+LIMITS[plat]+" se "+(charCount(text)-LIMITS[plat])+" zyada hai"});return;}
    if(bulkPast)past++;
    seen.add(bulkKey(plat,date,bulkAccount,text));
    posts.push({id:uid(),order:nextOrder(),platform:plat,account:bulkAccount,date:date,time:bulkTime||BEST[plat]||"", /* Cycle 38 (934) */status:date&&!bulkPast?"ready":"draft",text:text,media:"",comment:"",recycle:0,workspace_id:null,workspace_name:"",server_id:null,
      /* Cycle 20 (547): bulk post bhi poori shakl mein banti hai */
      post_type:"post",timezone:(document.getElementById("p-tz")||{}).value||"Asia/Karachi",
      history:[{at:karachiDate(),what:"Bulk se ayi"}],variants:{},
      result_reach:0,result_saves:0,result_clicks:0});
    added++;
  });
  const skippedBox=document.getElementById("bulk-skipped");
  const showSkipped=()=>{if(skippedBox)skippedBox.textContent=
    (skipped.length?"Skip hui lines, theek karke dobara daalo:\n"+skipped.map(x=>"Line "+x.e.lineNo+": "+x.why).join("\n"):"")
    +(notes.length?(skipped.length?"\n":"")+notes.join("\n"):"");};
  if(added&&!store.set("sm-posts",posts)){posts=snapshot;showSkipped();return;}
  if(added){ta.value=skipped.map(x=>x.e.raw).join("\n");updateBulkCount();renderPosts();renderDash();}
  showSkipped();
  if(!added)return toast("Koi post add nahi hui, "+plural(skipped.length,"line","lines")+" skip hui. Wajah neeche likhi hai");
  toast(plural(added,"post","posts")+" queue mein aa gayin"+
    (skipped.length?", "+plural(skipped.length,"line","lines")+" skip hui, textarea mein reh gayi":"")+
    (past?". "+plural(past,"post","posts")+" ka waqt guzar chuka tha, wo draft rakhi hain, nayi date de kar ready karo":"")); /* Cycle 24 (648) */
}
async function delPost(id){const i=posts.findIndex(x=>x.id===id);if(i<0)return;
  const removed=posts[i];
  if(removed.workspace_id&&removed.server_id){
    if(!backend.token)return toast("Team post delete karne ke liye backend login karo");
    if(!(await askConfirm("Team post server se bhi delete ho jayegi. Theek hai?")))return;
    try{await beFetch("/api/posts/"+removed.server_id,{method:"DELETE"});}
    catch(e){return toast("Delete nahi hui: "+e.message);}
  }
  posts.splice(i,1);
  if(!store.set("sm-posts",posts)){
    /* Cycle 20 (541): server se delete ho chuki team post local
       wapis nahi ati, warna wo ghayab post lagti rehti hai */
    if(!(removed.workspace_id&&removed.server_id))posts.splice(i,0,removed);
    renderPosts();renderDash();return;}
  if(editId===id){const stash=preEditDraft;resetEditUI();restoreStashOrClear(stash);}
  preserveFocus(()=>{renderPosts();renderDash();});
  if(removed.workspace_id&&removed.server_id){toast("Team post delete ho gayi");return;}
  toast("Post delete ho gayi",()=>{posts.splice(Math.min(i,posts.length),0,removed);
    if(store.set("sm-posts",posts)){renderPosts();renderDash();}});}

let calOffset=0,calView="month",calWeekOffset=0;
function setCalView(v){calView=v;
  document.getElementById("cal-view-month").setAttribute("aria-pressed",String(v==="month"));
  document.getElementById("cal-view-week").setAttribute("aria-pressed",String(v==="week"));
  document.getElementById("cal-prev").textContent=v==="week"?"Pichla hafta":"Pichla mahina";
  document.getElementById("cal-next").textContent=v==="week"?"Agla hafta":"Agla mahina";
  renderCal();}
function calMove(d){
  /* Cycle 37 (907): calendar had mein rehta hai, saal 0000-9999
     se bahar ja kar tareekh kharab shakl mein nahi banti */
  if(calView==="week")calWeekOffset=d===0?0:Math.max(-520,Math.min(520,calWeekOffset+d));
  else calOffset=d===0?0:Math.max(-120,Math.min(120,calOffset+d));
  renderCal();}
async function calDay(ds){
  if(editId){
    if(!(await askConfirm("Aik post ki edit chal rahi hai. Edit cancel karke "+ds+" ki nayi post banayen? Purani post waisi ki waisi rahegi, aur tumhara draft bhi wapis aa jayega.")))return;
    cancelEdit();
  }
  /* Cycle 22 (590): guzri date composer ke timezone se hai */
  if(ds<todayInTz((document.getElementById("p-tz")||{}).value||"Asia/Karachi")&&!(await askConfirm(ds+" guzar chuki hai. Is purani date ki post banayen? Ready karne par ye foran due ho jayegi.")))return;
  document.querySelector('[data-s="composer"]').click();
  document.getElementById("p-date").value=ds;
  // Issue 60: pehle se lagi time khud nahi badalti; khali ho tab best time
  if(!document.getElementById("p-time").value)bestTime();
  document.getElementById("p-date").value=ds;renderPreview();saveComposerDraft();
  toast(ds+" ki post likho");}
function openCalPost(id){editPost(id);}
function openQueueDay(ds){
  clearQueueFilters(false);
  queueDate=ds;
  const scope=document.getElementById("cal-workspace").value;
  openSection("queue");
  const workspace=document.getElementById("q-workspace");
  if([...workspace.options].some(o=>o.value===scope))workspace.value=scope;
  renderPosts();
}
function clearQueueDate(){queueDate="";renderPosts();document.getElementById("q-search").focus();}
function calVisible(p){
  const wf=(document.getElementById("cal-workspace")||{}).value||"";
  return !wf||(wf==="personal"?!p.workspace_id:String(p.workspace_id)===wf);
}
function calCell(ds,d,extra){
  const dayPosts=posts.filter(p=>p.date===ds&&calVisible(p)).sort((a,b)=>(postDueMs(a)-postDueMs(b))||(a.id-b.id)); /* Cycle 18 (491) + Cycle 19 (518) */
  const today=ds===karachiDate(); /* Cycle 23 (614) */
  const statusText=dayPosts.length?dayPosts.map(p=>STATUS_LABEL[p.status]||p.status).join(", "):"koi post nahi";
  return `<div class="day ${today?"today":""}" data-date="${ds}"><button type="button" class="daybtn" aria-label="${ds}, ${plural(dayPosts.length,"post","posts")}, ${esc(statusText)}. Nayi post banao" data-act="calDay" data-ev="click" data-args='["${escArg(ds)}"]'><span class="dnum">${esc(extra||d)}${today?" (aaj)":""}</span>${dayPosts.length?`<span class="chip chip-count">${plural(dayPosts.length,"post","posts")}</span>`:'<span class="addhint">+ post lagao</span>'}</button>${dayPosts.slice(0,calView==="week"?5:3).map(p=>`<button type="button" class="chip" draggable="true" data-post-id="${numId(p.id)}" title="Post kholo, ya drag karke date badlo" aria-label="${esc(p.platform)} post kholo: ${esc(sliceChars(effectiveVariant(p),60))}" data-act="openCalPost" data-ev="click" data-args='[${numId(p.id)}]'><b class="cal-plat">${esc(p.platform)}</b>${p.time?" "+esc(p.time):""} ${esc(sliceChars(effectiveVariant(p),28))}${charCount(effectiveVariant(p))>28?"…":""}</button>`).join("")}${dayPosts.length>(calView==="week"?5:3)?`<button type="button" class="chip chip-count" data-act="openQueueDay" data-ev="click" data-args='["${escArg(ds)}"]'>+${dayPosts.length-(calView==="week"?5:3)} aur, Queue mein dekho</button>`:""}</div>`;
}
function renderCal(){
  const cal=document.getElementById("cal");cal.classList.toggle("week",calView==="week");
  // Cycle 7 (147): calendar bhi brand/team wise filter hota hai
  const wsSel=document.getElementById("cal-workspace");
  if(wsSel){const seen=new Map();posts.forEach(p=>{if(p.workspace_id)seen.set(String(p.workspace_id),p.workspace_name||("workspace "+p.workspace_id));});
    const cur=wsSel.value;
    wsSel.innerHTML='<option value="">Sab posts</option><option value="personal">Sirf meri posts</option>'+[...seen].map(([v,l])=>`<option value="${esc(v)}">Team: ${esc(l)}</option>`).join("");
    wsSel.value=[...wsSel.options].some(o=>o.value===cur)?cur:"";}
  if(calView==="week"){
    /* Cycle 24 (639): hafta Karachi aaj se khulta hai, device ghari se nahi */
    const kParts=karachiDate().split("-").map(Number);
    const monday=new Date(kParts[0],kParts[1]-1,kParts[2]);
    monday.setDate(monday.getDate()-((monday.getDay()+6)%7)+calWeekOffset*7);
    const days=[...Array(7)].map((_,i)=>{const d=new Date(monday);d.setDate(d.getDate()+i);return d;});
    document.getElementById("cal-title").textContent=
      days[0].toLocaleDateString("en",{day:"numeric",month:"long"})+" se "+
      days[6].toLocaleDateString("en",{day:"numeric",month:"long",year:"numeric"})+
      " — khali din par click karo, usi date ki post banegi";
    cal.innerHTML=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(d=>`<div class="head">${d}</div>`).join("")+
      days.map(d=>calCell(localDate(d),d.getDate())).join("");
    wireCalDrag();return;
  }
  const kParts=karachiDate().split("-").map(Number); /* Cycle 24 (639) */
  const now=new Date(kParts[0],kParts[1]-1,1);now.setMonth(now.getMonth()+calOffset);
  const y=now.getFullYear(),m=now.getMonth();
  document.getElementById("cal-title").textContent=now.toLocaleString("en",{month:"long",year:"numeric"})+" — khali din par click karo, usi date ki post banegi";
  const first=(new Date(y,m,1).getDay()+6)%7,days=new Date(y,m+1,0).getDate(); /* Cycle 14 (388): mahina bhi Monday se, haftay jaisa */
  let html=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(d=>`<div class="head">${d}</div>`).join("");
  for(let i=0;i<first;i++)html+='<div class="day blank"></div>';
  for(let d=1;d<=days;d++){
    const ds=String(y).padStart(4,"0")+"-"+String(m+1).padStart(2,"0")+"-"+String(d).padStart(2,"0"); /* Cycle 28 (726) */
    html+=calCell(ds,d);
  }
  cal.innerHTML=html;
  wireCalDrag();
}
let dragCalId=null;
function wireCalDrag(){
  document.querySelectorAll("#cal .chip[draggable]").forEach(chip=>{
    chip.addEventListener("dragstart",e=>{dragCalId=+chip.dataset.postId;chip.classList.add("dragging");e.stopPropagation();
      try{e.dataTransfer.setData("text/plain",String(dragCalId));e.dataTransfer.effectAllowed="move";}catch(err){}});
    chip.addEventListener("dragend",()=>{chip.classList.remove("dragging");
      document.querySelectorAll("#cal .dragover").forEach(x=>x.classList.remove("dragover"));});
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
      if(p.workspace_id)return toast("Team post ki date Edit se badlo, approval flow se jayegi");
      if(p.status==="posted")return toast("Posted post ki date drag se nahi badalti");
      if(p.status==="ready"&&postDueMs(Object.assign({},p,{date:day.dataset.date}))<=Date.now()
        &&!(await askConfirm("Ye waqt guzar chuka hai. Ready post yahan lane par foran due ho jayegi. Phir bhi date badal dein?")))return; /* Cycle 28 (730) */
      const old=p.date,oldStatus=p.status;p.date=day.dataset.date;
      /* Cycle 15 (410): limit se lambi draft drag par ready nahi hoti */
      if(p.status==="draft"&&day.dataset.date>=todayInTz(p.timezone) /* Cycle 22 (590) */
        &&postDueMs(p)>Date.now() /* Cycle 24 (649): aaj ka guzra waqt ready nahi banta */
        &&charCount(effectiveVariant(p))<=(LIMITS[p.platform]||70000)
        &&charCount(p.comment||"")<=Math.min(5000,LIMITS[p.platform]||5000))p.status="ready"; /* Cycle 19 (501) + Cycle 28 (722) */
      if(!store.set("sm-posts",posts)){p.date=old;p.status=oldStatus;renderCal();return;}
      renderCal();renderPosts();renderDash();
      toast("Post "+day.dataset.date+" par chali gayi",()=>{p.date=old;p.status=oldStatus;
        if(store.set("sm-posts",posts)){renderCal();renderPosts();renderDash();}});});
  });
}
function saveNote(i,el){const prev=el.dataset.prev??notes[i]??"";
  /* Cycle 16 (439): lamba note reload par chup chaap nahi kat-ta */
  if(charCount(el.value)>500) /* Cycle 18 (490) */{el.value=prev;return toast("Note 500 characters ke andar rakho, kuch save nahi hua");}
  if(hasBadChars(el.value)){el.value=prev;return toast("Note mein chhupay control harf hain, saada text likho, kuch save nahi hua");} /* Cycle 36 (878) */
  notes[i]=el.value;
  if(store.set("sm-notes",notes)){el.dataset.prev=el.value;toast("Note save ho gaya");}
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
function renderAccounts(){
  const q=searchFold(((document.getElementById("acc-search")||{}).value||"").trim()); /* Cycle 26 (682) */
  const grp=(document.getElementById("acc-group")||{}).value||"";
  const connF=(document.getElementById("acc-conn")||{}).value||"";
  const groups={video:["Instagram","YouTube","TikTok","Snapchat"],text:["LinkedIn Profile","LinkedIn Page","X (Twitter)","Threads","Reddit","Bluesky","Mastodon","Tumblr","Pinterest","Facebook Page","Facebook Group","Google Business Profile"],chat:["WhatsApp Business","Telegram Channel","Discord"]};
  const rows=PLATFORMS.map((p,i)=>({p:p,i:i})).filter(({p,i})=>(!q||searchFold(p.name) /* Cycle 32 (811) */.includes(q) /* Cycle 26 (682) */||searchFold(p.user) /* Cycle 32 (811) */.includes(q) /* Cycle 26 (682) */||searchFold(String(notes[i]||"")) /* Cycle 32 (811) */.includes(q) /* Cycle 26 (682) */)
    &&(!grp||(groups[grp]||[]).includes(basePlatform(p.name)))
    &&(!connF||(connF==="connected")===isConnectedAccount(basePlatform(p.name),p.user)));
  setCount("acc-count",rows.length+" / "+PLATFORMS.length+" accounts");
  if(!PLATFORMS.length){document.getElementById("accounts").innerHTML=
    '<div class="empty"><b>Koi account nahi hai.</b> Upar walay button se apna pehla account add karo.</div>';
    renderNavCounts();return;}
  document.getElementById("accounts").innerHTML=rows.length?rows.map(({p,i})=>`
   <div class="item"><div class="main">
     <div class="title">${esc(p.name)} <span class="meta-text">${esc(p.user)}</span></div>
     <input aria-label="${esc(p.name)} ka note" placeholder="Note likho, followers waghera" value="${esc(notes[i]||"")}" class="note-input"
       data-act="saveNote" data-ev="change" data-args='[${i},"$this"]' data-act2="rememberPrev" data-ev2="focus" data-args2='["$this"]'>
   </div>
   <div class="acts"><button type="button" class="ghost small" data-edit-account="${i}">Edit</button><button type="button" class="ghost small" data-delete-account="${i}">Delete</button>${profileUrl(p)?`<a href="${esc(profileUrl(p))}" target="_blank" rel="noopener noreferrer">Kholo</a>`:""}</div></div>`).join(""):
   '<div class="empty"><b>Ye account nahi mila.</b> Search badal kar dekho.</div>';
  renderNavCounts();
}
let connections=[],myRole="",workspaceId=null,teamMembers=[],workspaces=[],auditLog=[];
let loadSeq={connections:0,team:0,queue:0,merge:0}; /* Cycle 12 (338): purana jawab naye ko nahi dabata */
// Cycle 11 (321): record mein code nahi, saaf Roman Urdu likha ata hai
const AUDIT_LABEL={"workspace.created":"Workspace bana","workspace.renamed":"Workspace ka naam badla","team.left":"Member team se gaya", /* Cycle 33 (823) */"team.invited":"Invite gaya","team.joined":"Team join hui","team.role_changed":"Role badla","team.removed":"Member hata","connection.started":"Connect shuru hua","connection.connected":"Account connect hua","connection.disconnected":"Account disconnect hua","connection.expired":"Token expire hua","connection.reconnect_needed":"Dobara connect chahiye","connection.refreshed":"Token refresh hua","connection.refresh_failed":"Token refresh nahi hua","connection.unverified":"Connection confirm nahi hua","post.approved":"Post approve hui","post.shared":"Share link bana","post.share_approve":"Client ne approve kiya","post.share_changes":"Client ne badalna kaha","post.share_comment":"Client ka comment aya"};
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
  const allRows=connectRows();
  const done=allRows.filter(r=>connStatus(r)==="connected").length;
  const need=allRows.filter(r=>connStatus(r)==="reconnect_needed").length;
  document.getElementById("connect-summary").textContent=
    (backend.token?"Backend mode: Connected sirf wahi hai jo provider ne server se confirm kiya hai. ":"Local mode: yahan ka Connected sirf is browser ka nishaan hai, asal check nahi hua. Backend login karo to connection server par confirm hokar save hoga. ")+
    done+" / "+allRows.length+" accounts connect hain."+(need?" "+need+" ko dobara connect karna hai, token expire ho gaya.":"")+(connections.some(c=>c.expiry_state==="expiring_soon")?" Kuch accounts ka token 7 din ke andar expire hoga, neeche nishaan laga hai.":"")
    +(window._lastPublish?" Aakhri publish: "+window._lastPublish+".":"");
  const label={connected:backend.token?"Connected hai":"Nishaan laga hai",reconnect_needed:"Dobara connect karo",pending:"Connect adhoora hai",disconnected:"Connect nahi hua"};
  const q=searchFold((document.getElementById("conn-search")?.value||"").trim()); /* Cycle 26 (682) */
  const f=document.getElementById("conn-filter")?.value||"";
  const rank={connected:0,reconnect_needed:1,pending:2,disconnected:3};
  const rows=allRows
    .filter(r=>{const c=connFor(r.platform,r.handle);const info=PLATFORM_DEFS.find(x=>x.name===r.platform)||{};
      return (!q||searchFold([r.platform,r.handle,r.label,connStatus(r),label[connStatus(r)]||"",c?c.provider:"",info.hint||"",info.mcp||""].join(" ")) /* Cycle 32 (811) */.includes(q) /* Cycle 26 (682) */) /* Cycle 18 (492) */
      &&(!f||connStatus(r)===f||(f==="disconnected"&&connStatus(r)==="pending"));})
    .slice().sort((a,b)=>rank[connStatus(a)]-rank[connStatus(b)]||a.platform.localeCompare(b.platform)||a.handle.localeCompare(b.handle));
  const cc=document.getElementById("conn-count");if(cc)cc.textContent=rows.length+" / "+allRows.length+" accounts";
  const groupLabel={connected:"Connected hain",reconnect_needed:"Dobara connect karna hai",pending:"Connect adhoora hai",disconnected:"Abhi connect nahi hue"};
  let lastGroup=null;
  document.getElementById("connect-list").innerHTML=rows.length?rows.map(r=>{
    const st=connStatus(r),c=connFor(r.platform,r.handle);
    const info=PLATFORM_DEFS.find(x=>x.name===r.platform)||{};
    const acts=st==="connected"
      ? `<button type="button" class="plain" data-act="disconnectPlatform" data-ev="click" data-args='["${escArg(r.platform)}","${escArg(r.handle)}","$this"]'>Disconnect karo</button>`
      : st==="reconnect_needed"||st==="pending"
        ? `<button type="button" class="plain" data-act="connectPlatform" data-ev="click" data-args='["${escArg(r.platform)}","${escArg(r.handle)}","$this"]'>Dobara connect karo</button><button type="button" class="plain" data-act="disconnectPlatform" data-ev="click" data-args='["${escArg(r.platform)}","${escArg(r.handle)}","$this"]'>Disconnect karo</button>`
        : `<button type="button" class="plain" data-act="connectPlatform" data-ev="click" data-args='["${escArg(r.platform)}","${escArg(r.handle)}","$this"]'>Connect karo, aik baar</button>`;
    const head=st!==lastGroup?`<div class="conn-group">${groupLabel[st]||esc(st)}</div>`:"";lastGroup=st;
    return head+`<div class="item"><div class="main">
     <div class="title">${esc(r.label)} <span class="meta-text">${esc(r.handle)}</span> <span class="badge ${st==="connected"?"posted":st==="reconnect_needed"?"due":"draft"}">${label[st]||esc(st)}</span>${c&&c.pending_reconnect?' <span class="badge ready">dobara connect adhoora hai, purana chal raha hai</span>':""}${c&&c.expiry_state==="expiring_soon"?' <span class="badge due">token jald expire hoga, dobara connect kar lo</span>':""}</div>
     <div class="desc">${esc(info.hint||"")} — MCP: ${esc(info.mcp||"")}${c&&c.connected_at?" — connect hua: "+esc(String(c.connected_at).slice(0,10)):""}${c&&c.token_expires_at?" — token expire: "+esc(String(c.token_expires_at).slice(0,10)):""}</div>
   </div><div class="acts acts-center">${acts}</div></div>`;}).join("")
    :'<div class="empty"><b>Koi account nahi mila.</b> Naam theek likho ya filter Sab platforms kar do.</div>';
  renderNavCounts();renderBestTimes();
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
    document.getElementById("connect-list").innerHTML=errorRow("Connections load nahi hue.",e.message,"loadConnections");
    return;}
  renderConnect();renderAccountSelect();
}
async function addAccountConnect(btn){
  const platInput=await askPrompt("Platform ka naam likho, maslan Instagram ya TikTok","");
  if(platInput===null)return;
  const plat=resolvePlatform(platInput);
  if(!plat)return toast("Platform samajh nahi aya. Naam waisa likho jaisa list mein hai");
  const handleInput=await askPrompt(plat+" ka doosra account handle likho","");
  if(handleInput===null)return;
  const handle=handleInput.trim();
  if(!handle)return toast("Handle likho");
  await connectPlatform(plat,handle,btn);
}
async function connectPlatform(name,presetHandle,btn){
  // Cycle 11 (309): provider ki screen click ke saath khulti hai.
  // Fetch ke baad window.open mobile browser rok deta tha.
  const providerWin=window.open("about:blank","_blank");
  if(providerWin)providerWin.opener=null;
  const closeWin=()=>{try{if(providerWin&&!providerWin.closed)providerWin.close();}catch(e){}};
  const handleInput=await askPrompt(name+" ka account handle likho, maslan @pixel_2tech",isPlaceholderHandle(presetHandle)?"":(presetHandle||""));
  if(handleInput===null){closeWin();return;} // cancel par khali tab bhi band
  const handle=normHandle40(handleInput.trim()); /* Cycle 40 (957) */
  if(!handle){closeWin();return toast("Handle likho, baghair handle account pehchana nahi jayega");}
  if(charCount(handle)>120) /* Cycle 18 (490) */{closeWin();return toast("Handle 120 characters ke andar rakho");} /* Cycle 12 (341) */
  if(/:\/\//.test(handle)||/\.(com|net|org|io|social)\//i.test(handle)||badHandleShape(handle)||/^@+$/.test(handle)||invisibleHandle(handle)){closeWin();return toast("Handle sirf username likho, poora profile link ya ajeeb nishan wala handle nahi. Maslan @pixel_2tech");} /* Cycle 15 (422) + Cycle 37 (901) */
  const info=PLATFORM_DEFS.find(p=>p.name===name)||{};
  const provider=info.mcp&&info.mcp.includes("BulkPublish")?"bulkpublish":info.mcp&&info.mcp.includes("Upload-Post")?"upload-post":"manual";
  if(btn)btn.disabled=true;
  try{
    if(!backend.token){
      /* Cycle 24 (643): manual platform par Facebook Groups nahi
         khulta. Wahan khud connect karo, yahan sirf nishaan lagta hai. */
      const localUrl=provider==="bulkpublish"?"https://app.bulkpublish.com":provider==="upload-post"?"https://www.upload-post.com":"";
      if(localUrl){
        if(providerWin&&!providerWin.closed)providerWin.location.href=localUrl;
        else window.open(localUrl,"_blank","noopener");
      }else closeWin();
      if(await askConfirm(name+" "+handle+(localUrl?" wahan connect kar diya?":" apni app/site par khud connect kar diya?")+" OK dabane se yahan sirf nishaan lagega, asal check backend login ke baad provider se hoga.")){
        const key=connKey(name,handle),prev=connected[key];connected[key]=true;
        if(!store.set("sm-connected",connected)){connected[key]=prev;renderConnect();return;}
        renderConnect();renderAccountSelect();toast(handle+" par nishaan lag gaya. Asal confirm backend se hoga");
      }
      return;
    }
    if(!workspaceId)await loadWorkspaces();
    const start=await beFetch("/api/connections/start",{method:"POST",body:JSON.stringify({platform:name,handle:handle,provider:provider,workspace_id:workspaceId||undefined})});
    if(start.connect_url){
      if(providerWin&&!providerWin.closed)providerWin.location.href=start.connect_url;
      else window.open(start.connect_url,"_blank","noopener");
    }else closeWin();
    if(!(await askConfirm(name+" "+handle+" ki screen par aik baar approve kar do, phir yahan OK dabao. Server provider se check karke hi Connected lagayega."))){
      toast("Connect adhoora reh gaya, purana haal waisa hi hai. Jab marzi ho dobara try karo");
      await loadConnections();return;
    }
    await beFetch("/api/connections/complete",{method:"POST",body:JSON.stringify({connection_id:start.connection_id,state:start.state}) /* Cycle 23 (606): handle provider pehchan nahi hai */});
    await loadConnections();toast(handle+" connect ho gaya, provider ne confirm kar diya");
  }catch(e){
    closeWin();
    toast("Connect confirm nahi hua: "+e.message);
    await loadConnections();
  }finally{if(btn)btn.disabled=false;}
}
async function disconnectPlatform(name,handle,btn,skipConfirm){
  if(!skipConfirm&&!(await askConfirm(name+" "+handle+" disconnect kar dein? Sirf yehi account band hoga, baqi chaltay rahenge. Token foran delete ho jayega.")))return;
  if(btn)btn.disabled=true;
  try{
    const c=connFor(name,handle);
    /* Cycle 13 (357): backend login ho aur connection yahan load hi
       na hua ho to sirf local nishaan hata kar "disconnect ho gaya"
       kehna jhoot tha, server par account connected rehta tha */
    if(backend.token&&!c){
      await loadConnections();
      if(!connFor(name,handle))return toast("Ye connection server par nahi mila, pehle Connect section mein load karke dobara dekho");
      return disconnectPlatform(name,handle,btn,true); /* Cycle 14 (386): confirm dobara nahi */
    }
    if(backend.token&&c){
      await beFetch("/api/connections/"+c.id,{method:"DELETE"});
    }
    const key=connKey(name,handle),prevD=connected[key];connected[key]=false;
    if(!store.set("sm-connected",connected)){connected[key]=prevD;renderConnect();return;}
    await loadConnections();toast(handle+" disconnect ho gaya");
  }catch(e){toast("Disconnect nahi hua: "+e.message);}
  finally{if(btn)btn.disabled=false;}
}
/* ---- WhatsApp tool (whatsapp-tool folder): alag chalta hai, yahan sirf haal aur raasta ---- */
const WA_DEFAULT_URL="http://localhost:4000";
function cleanWaUrl(v){
  try{const u=new URL(String(v||"").trim());
    if(!/^https?:$/.test(u.protocol)||u.username||u.password)return "";
    /* CSP sirf https aur localhost ko jane deti hai, baqi http address kabhi nahi chalte */
    if(u.protocol==="http:"&&!["localhost","127.0.0.1","[::1]"].includes(u.hostname))return "";
    return u.origin;}catch(e){return "";}
}
function waUrl(){return cleanWaUrl(store.get("sm-whatsapp-url",""))||WA_DEFAULT_URL;}
function paintWaStatus(text,facts){
  const st=document.getElementById("wa-status"),box=document.getElementById("wa-facts");
  if(st)st.textContent=text;
  if(box)box.innerHTML=(facts||[]).length?`<dl class="facts">${facts.map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>`:"";
}
let waCheckSeq=0;
async function checkWhatsApp(btn){
  const base=waUrl(),seq=++waCheckSeq;
  const open=document.getElementById("wa-open");if(open)open.href=base+"/";
  paintWaStatus("Check ho raha hai...");
  if(btn)btn.disabled=true;
  const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),5000);
  try{
    const r=await fetch(base+"/ready",{signal:ctl.signal,cache:"no-store"});
    const d=await r.json();
    if(seq!==waCheckSeq)return;
    const live=d.mode==="live";
    paintWaStatus(
      (live?"Chal raha hai, asal WhatsApp number connected hai.":"Chal raha hai, lekin Test mode mein. Asal number abhi connect nahi, is liye koi asal message nahi jata.")
        +(d.status==="ready"?"":" Database jawab nahi de raha."),
      [["Mode",live?"Live":"Test mode"],
       ["Database",({ok:"Theek hai",memory:"Sirf memory mein, restart par data jata hai",error:"Masla hai"})[d.checks&&d.checks.database]||"Maloom nahi"],
       ["AI assistant",({fixture:"Test jawab, asal AI nahi",live:"Asal AI chal raha hai",off:"Band hai"})[d.checks&&d.checks.aiMode]||String(d.checks&&d.checks.aiMode||"Maloom nahi")],
       ["Store",({fixture:"Test products, asal store nahi",live:"Asal store jura hua hai"})[d.checks&&d.checks.storeBackend]||String(d.checks&&d.checks.storeBackend||"Maloom nahi")]].concat((d.configWarnings||[]).slice(0,3).map(w=>["Tool ki warning, English mein",String(w).slice(0,200)])));
  }catch(e){
    if(seq!==waCheckSeq)return;
    paintWaStatus("Tool nahi mil raha ("+base+"). Ya wo chal nahi raha, ya address ghalat hai. Neeche ke steps se chalao, phir dobara check karo.");
  }finally{clearTimeout(timer);if(btn)btn.disabled=false;}
}
function saveWhatsAppUrl(btn){
  const el=document.getElementById("wa-url"),raw=el.value.trim();
  if(raw&&!cleanWaUrl(raw)){el.focus();return toast("Address https:// se shuru karo, ya localhost ka http://localhost:4000 likho");}
  const clean=raw?cleanWaUrl(raw):"";
  if(!store.set("sm-whatsapp-url",clean))return;
  el.value=clean||WA_DEFAULT_URL;
  toast(clean?"Address save ho gaya":"Pehla address wapis laga diya");
  return checkWhatsApp(btn);
}
function renderWhatsApp(){
  const el=document.getElementById("wa-url");
  if(el&&document.activeElement!==el)el.value=waUrl();
  const open=document.getElementById("wa-open");if(open)open.href=waUrl()+"/";
}
/* ---- Employees: browser mein, backend ke baghair ---- */
function empRoleOptions(sel){return Object.entries(EMP_ROLES).map(([v,l])=>`<option value="${v}"${v===sel?" selected":""}>${l}</option>`).join("");}
let employeeEditingId=null, employeeFromComposer=false;
function employeeFormError(message="",field){
  const err=document.getElementById("emp-error");
  err.textContent=message;err.hidden=!message;
  for(const input of document.querySelectorAll("#emp-form input")){input.removeAttribute("aria-invalid");input.removeAttribute("aria-describedby");}
  if(field){field.setAttribute("aria-invalid","true");field.setAttribute("aria-describedby","emp-error");field.focus();}
}
function showEmployeeForm(employee=null,fromComposer=false){
  const dialog=document.getElementById("emp-dialog");
  if(dialog.open)return;
  employeeEditingId=employee?.id??null;
  employeeFromComposer=fromComposer;
  for(const key of ["name","job","email","phone","role"]){
    const input=document.getElementById("emp-"+key);
    input.value=employee?.[key]??(key==="role"?"editor":"");
  }
  document.getElementById("emp-form-title").textContent=employee?"ساتھی کی معلومات بدلیں":"ساتھی شامل کریں";
  employeeFormError();
  dialog.showModal();
}
function toggleEmployeeForm(force){
  const dialog=document.getElementById("emp-dialog");
  if(force===false){if(dialog.open)dialog.close();return;}
  showEmployeeForm();
}
function openEmployeeFromComposer(){showEmployeeForm(null,true);}
function addEmployee(){
  const nameEl=document.getElementById("emp-name"),jobEl=document.getElementById("emp-job");
  const emailEl=document.getElementById("emp-email"),phoneEl=document.getElementById("emp-phone");
  const name=nameEl.value.trim().replace(/\s+/g," "),job=jobEl.value.trim().replace(/\s+/g," ");
  const email=emailEl.value.trim(),phoneRaw=phoneEl.value.trim(),phone=cleanPhone(phoneRaw);
  const role=document.getElementById("emp-role").value;
  if(!name)return employeeFormError("ساتھی کا نام لکھیں۔",nameEl);
  if(charCount(name)>80)return employeeFormError("نام ۸۰ حروف سے زیادہ نہیں ہو سکتا۔",nameEl);
  if(charCount(job)>80)return employeeFormError("کام کی تفصیل ۸۰ حروف سے زیادہ نہیں ہو سکتی۔",jobEl);
  if(email&&(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||charCount(email)>120))return employeeFormError("درست ای میل لکھیں یا خانہ خالی چھوڑ دیں۔",emailEl);
  if(phoneRaw&&(!phone||phone.startsWith("0")))return employeeFormError("ملکی کوڈ کے ساتھ نمبر لکھیں، یا خانہ خالی چھوڑ دیں۔",phoneEl);
  const existing=employees.find(e=>e.id===employeeEditingId);
  if(employeeEditingId&&!existing)return employeeFormError("یہ ساتھی اب فہرست میں نہیں ہے۔");
  if(!existing&&employees.length>=EMP_LIMIT)return employeeFormError("ساتھیوں کی فہرست میں مزید گنجائش نہیں ہے۔");
  const others=employees.filter(e=>e.id!==employeeEditingId);
  if(others.some(e=>e.name.toLowerCase()===name.toLowerCase()))return employeeFormError("اس نام سے ایک ساتھی پہلے ہی موجود ہے۔",nameEl);
  if(email&&others.some(e=>e.email.toLowerCase()===email.toLowerCase()))return employeeFormError("یہ ای میل پہلے سے کسی ساتھی کے لیے درج ہے۔",emailEl);
  const person={id:existing?.id??uid(),name,job,email,phone,role:Object.hasOwn(EMP_ROLES,role)?role:"editor",added:existing?.added??karachiDate()};
  const next=existing?employees.map(e=>e.id===person.id?person:e):[...employees,person];
  if(!store.set("sm-employees",next))return employeeFormError("معلومات محفوظ نہیں ہو سکیں۔ دوبارہ کوشش کریں۔");
  employees=next;
  const assign=employeeFromComposer;
  document.getElementById("emp-dialog").close();
  renderEmployees();
  if(assign){
    const select=document.getElementById("p-assignee");
    select.value=String(person.id);saveComposerDraft();select.focus();
  }else if(existing){
    renderPosts();
    document.querySelector(`[data-employee-id="${person.id}"] [data-act="editEmployee"]`)?.focus();
  }else document.getElementById("emp-open").focus();
  toast(assign?"ساتھی شامل کر کے اس اشاعت کے لیے منتخب کر دیا گیا۔":existing?"ساتھی کی معلومات محفوظ ہو گئیں۔":"ساتھی فہرست میں شامل ہو گیا۔");
}
function removeEmployee(id){
  const e=employees.find(x=>x.id===+id);if(!e)return;
  const prevEmp=employees,prevAssign={...assignees};
  employees=employees.filter(x=>x.id!==e.id);
  Object.keys(assignees).forEach(k=>{if(+assignees[k]===e.id)delete assignees[k];});
  if(!store.set("sm-employees",employees)){employees=prevEmp;assignees=prevAssign;return;}
  store.set("sm-assign",assignees);
  renderEmployees();renderPosts();
  toast(e.name+" hat gaya. Us ki posts ab kisi ko assign nahi hain",()=>{
    employees=prevEmp;assignees=prevAssign;store.set("sm-employees",employees);store.set("sm-assign",assignees);renderEmployees();renderPosts();});
}
function changeEmployeeRole(id,role){
  const e=employees.find(x=>x.id===+id);if(!e||!EMP_ROLES[role])return;
  const prev=e.role;e.role=role;
  if(!store.set("sm-employees",employees)){e.role=prev;renderEmployees();return;}
  toast(e.name+" ab "+EMP_ROLES[role]+" hai");
}
function editEmployee(id){
  const employee=employees.find(e=>e.id===+id);
  if(employee)showEmployeeForm(employee);
}
function sendToEmployee(id){
  const p=posts.find(x=>x.id===+id);if(!p)return toast("Ye post ab nahi mili");
  const e=assigneeOf(p);
  if(!e)return toast("Pehle post kisi employee ko do: Edit karo, phir 'Kis employee ke paas hai' chuno");
  if(!e.phone)return toast(e.name+" ka WhatsApp number nahi likha. Meri team mein Badlo dabao aur number likho");
  const cap=effectiveVariant(p),short=charCount(cap)>600?sliceChars(cap,600)+"...":cap;
  const text=["Assalam o alaikum "+e.name+", ye post tumhare paas hai.","",
    p.platform+(p.account?" "+p.account:"")+" — "+(p.date||"date nahi lagi")+(p.time?" "+p.time:""),"",short,
    ...(safeUrl(p.media)?["","Media: "+safeUrl(p.media)]:[])].join("\n");
  window.open("https://wa.me/"+e.phone+"?text="+encodeURIComponent(text),"_blank","noopener");
  toast("واٹس ایپ کا مسودہ تیار ہے۔ پیغام ابھی نہیں بھیجا گیا۔");
}
function filterByEmployee(id){
  clearQueueFilters(false);
  openSection("queue");
  const sel=document.getElementById("q-assignee");if(sel){sel.value=String(id);renderPosts();}
}
function renderEmployees(){
  /* Hati hui posts ke assign kiye hue ishaaray saaf */
  const live=new Set(posts.map(p=>String(p.id)));
  const stale=Object.keys(assignees).filter(k=>!live.has(k));
  if(stale.length){stale.forEach(k=>delete assignees[k]);store.set("sm-assign",assignees);}
  const counts={};
  posts.forEach(p=>{const e=assigneeOf(p);if(!e)return;const c=counts[e.id]||(counts[e.id]={open:0,done:0});if(p.status==="posted")c.done++;else c.open++;});
  const list=document.getElementById("emp-list");
  if(list){
    list.innerHTML=employees.length?employees.map(e=>{const c=counts[e.id]||{open:0,done:0};return `<div class="item employee-copy" lang="ur" dir="rtl" data-employee-id="${e.id}"><div class="main">
      <div class="title"><bdi>${esc(e.name)}</bdi>${e.job?` <bdi class="meta-text">${esc(e.job)}</bdi>`:""}</div>
      <div class="desc">${e.email?`<bdi>${esc(e.email)}</bdi> · `:""}${e.phone?`<bdi>${esc(e.phone)}</bdi> · `:""}${c.open} زیرِ کار، ${c.done} شائع</div></div>
      <div class="acts acts-center">
        <select aria-label="${esc(e.name)} کا کردار" data-act="changeEmployeeRole" data-ev="change" data-args='[${e.id},"$value"]' class="wauto">${empRoleOptions(e.role)}</select>
        <button type="button" class="plain" data-act="filterByEmployee" data-ev="click" data-args='[${e.id}]'>اشاعتیں دیکھیں</button>
        <button type="button" class="plain" data-act="editEmployee" data-ev="click" data-args='[${e.id}]'>ترمیم کریں</button>
        <button type="button" class="plain" data-act="removeEmployee" data-ev="click" data-args='[${e.id}]'>ہٹائیں</button>
      </div></div>`;}).join("")
      :'<div class="empty employee-copy" lang="ur" dir="rtl"><b>ابھی کوئی ساتھی نہیں</b> اوپر سے پہلا ساتھی شامل کریں۔</div>';
  }
  const title=document.getElementById("emp-title");if(title)title.textContent="ساتھی"+(employees.length?" ("+employees.length+")":"");
  const opts='<option value="">کسی کو نہیں</option>'+employees.map(e=>`<option value="${e.id}">${esc(e.name)}</option>`).join("");
  const pa=document.getElementById("p-assignee");
  if(pa){const cur=pa.value;pa.innerHTML=opts;pa.value=employees.some(e=>String(e.id)===cur)?cur:"";}
  const qa=document.getElementById("q-assignee");
  if(qa){const cur=qa.value;qa.innerHTML='<option value="">Sab employees</option><option value="none">Kisi ko nahi di</option>'+employees.map(e=>`<option value="${e.id}">${esc(e.name)}</option>`).join("");
    qa.value=[...qa.options].some(o=>o.value===cur)?cur:"";qa.hidden=!employees.length;}
  const nav=document.getElementById("nav-team");
  if(nav&&!backend.token)nav.textContent=employees.length?employees.length+" banday":"";
}
/* Cycle 14 (385): owner ko neeche karna bhi UI se hota hai */
function renderTeam(){
  renderEmployees();
  const el=document.getElementById("team-list");if(!el)return;
  const st=document.getElementById("team-status");
  if(!backend.token){
    st.textContent="Backend login nahi hai. Library mein backend address aur login karo, phir team yahan chalegi.";
    el.innerHTML='<div class="empty"><b>Team backend ke saath chalti hai.</b> Pehle Library se login karo.<div class="emptyact"><button type="button" class="btn" data-act="openSection" data-ev="click" data-args=\'[\"library\"]\'>Backend login karo</button></div></div>';
    const au=document.getElementById("team-audit");if(au)au.innerHTML="";
    return;
  }
  st.textContent="Tumhara role: "+(myRole||"load ho raha hai")+". Editor draft/review banata hai, admin ya owner ready approve karta hai.";
  el.innerHTML=teamMembers.length?teamMembers.map(m=>`<div class="item"><div class="main">
    <div class="title">${esc(m.name||m.email)} <span class="badge ${m.status==="active"?"posted":"ready"}">${m.status==="active"?"Team mein hai":"Invite gaya hai"}</span></div>
    <div class="desc">${esc(m.email)} — role: ${esc(m.role)}${m.status!=="active"&&m.invite_expires_at?" — invite expire: "+esc(String(m.invite_expires_at).slice(0,10)):""}</div></div>
   <div class="acts acts-center">
    ${myRole==="owner"?`<select aria-label="${esc(m.email)} ka role badlo" data-act="changeRole" data-ev="change" data-args='[${serverId(m.id)},"$value","$this"]' class="wauto">
      ${["owner","admin","editor","viewer"].map(r=>`<option value="${r}"${m.role===r?" selected":""}>${r}</option>`).join("")}</select>`:""}
    ${m.status!=="active"?`<button type="button" class="plain" data-act="copyPendingInvite" data-ev="click" data-args='["${escArg(m.email)}"]'>Invite link copy karo</button>`:""}
    ${m.role!=="owner"&&(myRole==="owner"||myRole==="admin")?`<button type="button" class="plain" data-act="removeMember" data-ev="click" data-args='[${serverId(m.id)},"${escArg(m.email)}","$this",${m.status!=="active"}]'>${m.status!=="active"?"Invite cancel karo":"Hatao"}</button>`:""}
   </div></div>`).join("")
   :'<div class="empty"><b>Abhi team mein sirf tum ho.</b> Upar email likh kar pehla banda add karo.</div>';
  const nav=document.getElementById("nav-team");
  if(nav)nav.textContent=teamMembers.filter(m=>m.status==="active").length?teamMembers.filter(m=>m.status==="active").length+" banday":"";
  const au=document.getElementById("team-audit");
  if(au)au.innerHTML=auditLog.length?auditLog.slice(0,30).map(a=>`<div class="item"><div class="main">
    <div class="title">${esc(AUDIT_LABEL[a.action]||a.action)} <span class="meta-text">${esc(String(a.created_at||"").slice(0,16))}</span></div>
    <div class="desc">${esc(a.actor_email||"")} — ${esc(a.target||"")}${a.detail?" — "+esc(a.detail):""}</div></div></div>`).join("")
    :'<div class="empty"><b>Record khali hai.</b> '+(myRole==="admin"||myRole==="owner"?"Connect, invite ya approve hoga to yahan ayega.":"Ye record sirf admin aur owner ko dikhta hai.")+'</div>';
  renderComposerWorkspace();
  const pend=pendingInvites().filter(x=>String(x.workspace_id)===String(workspaceId));
  const out=document.getElementById("team-invite-out");
  if(out&&pend.length&&!out.textContent)paintInviteOut(pend[pend.length-1]);
  else if(out&&teamMembers.some(m=>m.status!=="active")&&!pend.length&&!out.textContent)
    out.textContent="Pending invite hai lekin us ka link is browser mein save nahi hai. Upar usi email par naya invite bhejo, naya link ban jayega.";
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
  workspaceId=+id||null;
  try{workspaceId?localStorage.setItem("sm-workspace-id",String(workspaceId)):localStorage.removeItem("sm-workspace-id")}catch(e){}
  const cur=workspaces.find(w=>w.id===workspaceId);if(cur)myRole=cur.role;
  await loadTeam();await loadConnections();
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
    el.innerHTML='<div class="empty"><b>Backend login nahi hai.</b> Publish abhi copy-paste hai. Backend chalao aur login karo to scheduler ka haal yahan ayega.<div class="emptyact"><button type="button" class="ghost" data-act="openSection" data-ev="click" data-args=\'[\"library\"]\'>Backend login karo</button></div></div>';
    return;
  }
  try{
    const d=await beFetch("/api/queue");
    if(seq!==loadSeq.queue)return;
    const rows=d.queue||[];
    const lastPub=rows.find(q=>q.state==="published");
    window._lastPublish=lastPub?String(lastPub.processed_at||lastPub.due_at||"").slice(0,16):"";
    const label={published:"Publish ho gayi",copy_paste:"Copy-paste mein hai",failed:"Fail hui",queued:"Line mein hai"};
    el.innerHTML=rows.length?rows.slice(0,20).map(q=>`<div class="item"><div class="main">
      <div class="meta"><span>${esc(q.platform)}${q.account?" — "+esc(q.account):""}</span><span>${esc(q.due_at||"")}</span>
      <span class="badge ${q.state==="published"?"posted":q.state==="failed"?"due":"ready"}">${label[q.state]||esc(q.state)}</span></div>
      <div class="text">${esc(sliceChars(String(q.text||""),120))}</div>
      ${q.detail?`<div class="desc">${esc(q.detail)}</div>`:""}</div>
      ${q.state==="failed"?`<div class="acts"><button type="button" class="plain" data-act="retryPublish" data-ev="click" data-args='[${serverId(q.post_id)},"$this"]'>Dobara line mein lagao</button></div>`:""}</div>`).join("")
      :'<div class="empty"><b>Abhi koi post publish line mein nahi gayi.</b> Ready post ka waqt ayega to scheduler yahan likhega.</div>';
  }catch(e){
    if(seq!==loadSeq.queue)return;
    el.innerHTML=errorRow("Publish ka haal load nahi hua.",e.message,"loadPublishQueue");
  }
}
async function retryPublish(postId,btn){
  return withBusy(btn,async()=>{
    try{const d=await beFetch("/api/queue/"+postId+"/retry",{method:"POST",body:"{}"});
      toast(d.note||"Post dobara publish line mein lag gayi");await loadPublishQueue(); /* Cycle 15 (415) */
    }catch(e){toast("Dobara nahi lagi: "+e.message);}
  });
}
async function loadTeam(btn){if(btn)return withBusy(btn,()=>loadTeam());
  const seq=++loadSeq.team;
  if(!backend.token){renderTeam();return;}
  document.getElementById("team-list").innerHTML=skeletonRows();
  try{
    await loadWorkspaces();
    if(seq!==loadSeq.team)return;
    if(!workspaceId)throw new Error("Workspace nahi mila");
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
    document.getElementById("team-list").innerHTML=errorRow("Team load nahi hui.",e.message,"loadTeam");
    return;}
  renderTeam();
  mergeTeamPosts();
}
async function createWorkspace(btn){return withBusy(btn,()=>createWorkspaceInner());}
async function createWorkspaceInner(){
  const name=document.getElementById("team-new-ws").value.trim();
  if(!name)return toast("Workspace ka naam likho");
  if(!backend.token)return toast("Pehle Library mein backend login karo");
  try{const d=await beFetch("/api/workspaces",{method:"POST",body:JSON.stringify({name:name})});
    workspaceId=d.workspace.id;try{localStorage.setItem("sm-workspace-id",String(workspaceId))}catch(e){}document.getElementById("team-new-ws").value="";
    await loadTeam();await loadConnections();toast("Workspace ban gaya: "+name);
  }catch(e){toast("Nahi bana: "+e.message);}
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
  out.textContent=inv.email+" ko ye link bhej do: "+link
    +" — wo link khol kar apni email se login karega, workspace aur token khud bhar jayenge, phir Team join dabayega."
    +(inv.expires_at?" Link "+String(inv.expires_at).slice(0,10)+" ko expire ho jayega.":"")
    +" Jab tak invite pending hai, ye link yahan aur members list se dobara copy ho sakta hai. ";
  const copyBtn=document.createElement("button");copyBtn.type="button";copyBtn.className="ghost small";
  copyBtn.textContent="Invite link copy karo";
  copyBtn.onclick=()=>copyText(link,"Invite link copy ho gaya");
  out.appendChild(copyBtn);
}
function copyPendingInvite(email){
  const inv=pendingInvites().find(x=>String(x.workspace_id)===String(workspaceId)
    &&String(x.email||"").toLowerCase()===String(email||"").toLowerCase());
  if(!inv)return toast("Is invite ka link yahan save nahi hai. Upar se naya invite bhejo, naya link ban jayega");
  paintInviteOut(inv);
  copyText(inviteLinkFor(inv.workspace_id,inv.token),"Invite link copy ho gaya");
}
async function inviteMember(btn){return withBusy(btn,()=>inviteMemberInner());}
async function inviteMemberInner(){
  const email=document.getElementById("team-email").value.trim();
  const role=document.getElementById("team-role").value;
  if(!email)return toast("Email likho");
  if(!backend.token)return toast("Pehle Library mein backend login karo");
  try{
    if(!workspaceId)await loadTeam();
    const d=await beFetch("/api/workspaces/"+workspaceId+"/invite",{method:"POST",body:JSON.stringify({email:email,role:role})});
    const inv={email:email,role:role,workspace_id:workspaceId,token:d.invite_token,expires_at:d.invite_expires_at||""};
    savePendingInvite(inv);
    document.getElementById("team-email").value="";
    await loadTeam();paintInviteOut(inv);
    toast("Invite tayyar hai, link usay bhej do");
  }catch(e){toast("Invite nahi gaya: "+e.message);}
}
async function acceptInvite(btn){return withBusy(btn,()=>acceptInviteInner());}
async function acceptInviteInner(){
  const wsId=document.getElementById("team-accept-ws").value.trim();
  if(!/^\d+$/.test(wsId))return toast("Workspace number sirf number likho");
  const token=document.getElementById("team-accept-token").value.trim();
  if(!wsId||!token)return toast("Workspace number aur token dono likho");
  if(!backend.token)return toast("Pehle Library mein backend login karo, apni email se");
  try{const d=await beFetch("/api/workspaces/"+wsId+"/accept",{method:"POST",body:JSON.stringify({token:token})});
    workspaceId=+wsId;try{localStorage.setItem("sm-workspace-id",String(workspaceId))}catch(e){}
    document.getElementById("team-accept-token").value="";
    history.replaceState(null,"","#team");
    await loadTeam();await loadConnections();toast("Team join ho gayi, tumhara role: "+d.role);
  }catch(e){toast("Join nahi hua: "+e.message);}
}
async function changeRole(memberId,role,el){
  // Cycle 9 (271): owner banana UI se mumkin hi nahi tha, backend tayyar tha
  if(role!=="owner"&&teamMembers.some(m=>m.id===memberId&&m.role==="owner")
     &&!(await askConfirm("Is owner ko "+role+" kar dein? Aakhri owner ho to server rok dega."))){
    await loadTeam();return;}
  if(role==="owner"&&!(await askConfirm("Is banday ko owner bana dein? Workspace ka owner wahi ho jayega, tum bhi owner rahoge."))){
    await loadTeam();return;}
  if(el)el.disabled=true;
  try{await beFetch("/api/workspaces/"+workspaceId+"/members/"+memberId,{method:"PUT",body:JSON.stringify({role:role})});
    await loadTeam();toast("Role badal gaya: "+role);
  }catch(e){toast("Role nahi badla: "+e.message);await loadTeam();}
  finally{if(el)el.disabled=false;}
}
async function removeMember(memberId,email,btn,isInvite){
  if(!(await askConfirm(isInvite?email+" ka invite cancel kar dein? Token phir kaam nahi karega.":email+" ko team se hata dein? Us ka access foran band ho jayega.")))return;
  if(btn)btn.disabled=true;
  try{await beFetch("/api/workspaces/"+workspaceId+"/members/"+memberId,{method:"DELETE"});
    if(isInvite)dropPendingInvite(workspaceId,email);
    await loadTeam();toast(isInvite?"Invite cancel ho gaya":"Member hat gaya");
  }catch(e){toast("Nahi hata: "+e.message);}
  finally{if(btn)btn.disabled=false;}
}

function addOutreach(){
  const brandEl=document.getElementById("o-brand");
  const brand=normBrand(brandEl.value);
  if(!brand)return toast(/\/|:\/\//.test(brandEl.value)?"Brand ka naam ya @handle likho, poora link nahi":"Brand ka naam likho"); /* Cycle 34 (841) */
  if(charCount(brand)>120||charCount(preserveText(document.getElementById("o-issue").value))>1000 /* Cycle 32 (799) */) /* Cycle 18 (490) */
    return toast("Brand 120 aur website ka masla 1,000 characters ke andar rakho"); /* Cycle 14 (384) */
  if(brand.startsWith("@")&&badHandleShape(brand))return toast("Brand sirf @handle ya naam likho, ajeeb nishan wala handle nahi chalta"); /* Cycle 37 (901) */
  if(hasBadChars(brandEl.value)||hasBadChars(document.getElementById("o-issue").value)) /* Cycle 36 (878) */
    return toast("Brand ya website ke maslay mein chhupay control harf hain, saada text paste karo");
  // Cycle 7 (225): duplicate brand add nahi hota. Pehle confirm par
  // add ho jata tha, phir backend sync poora ruk jata tha.
  if(outreach.some(x=>normSearch(normBrand(x.brand))===normSearch(brand))) /* Cycle 27 (705) */
    return toast(brand+" pehle se list mein hai, dobara add nahi kiya");
  const dateEl=document.getElementById("o-date");
  const today=(dateEl&&dateEl.value)||karachiDate();
  if(!validDate(today)||today>karachiDate())return toast("DM ki tareekh aaj ya pehle ki likho"); /* Cycle 21 (562) */
  if(outreach.length>=5000)return toast("Brands 5,000 ki had par hain, pehle kuch puranay hatao"); /* Cycle 34 (853) */
  outreach.push({id:uid(),brand:brand,from:document.getElementById("o-from").value,
    date:today,status:"sent",statusDate:today,statusDates:{sent:today},
    website_issue:preserveText(document.getElementById("o-issue").value),note:"",reply:"",next_action:""}); /* Cycle 32 (799) */
  if(!store.set("sm-outreach",outreach)){outreach.pop();return;}
  brandEl.value="";document.getElementById("o-issue").value="";
  if(dateEl)dateEl.value=karachiDate();
  renderOutreach();renderDash();brandEl.focus();
  toast(brand+" add ho gaya, DM gaya");
}
function outreachHTML(o){
  const days=daysSince(o.date);
  const due=isDue(o)?(o.status==="sent"?"Follow-up 1 due hai":"Follow-up 2 due hai"):"";
  const badgeCls=o.status==="replied"?"posted":o.status==="closed"?"closed":"ready";
  return `<div class="item"><div class="main">
    <div class="meta"><span>${o.from?esc(o.from)+" se gaya":"account nahi likha"}</span><span>DM: ${esc(o.date)}</span><span>${days===0?"aaj":plural(days,"din pehle","din pehle")}</span>
    <span class="badge ${badgeCls}">${OUT_LABEL[o.status]||esc(o.status)}</span>
    <span>${esc(OUT_LABEL[o.status]||o.status)}: ${esc(o.statusDate||o.date)}</span>
    ${due?`<span class="badge due">${due}</span>`:""}</div>
    <div class="text">${esc(o.brand)}</div>
    ${o.website_issue?`<div class="desc mt2">Website ka masla: ${esc(o.website_issue)}</div>`:""}
    ${o.note?`<div class="desc mt2">Note: ${esc(o.note)}</div>`:""}
    ${o.reply?`<div class="desc mt2">Jawab: ${esc(o.reply)}</div>`:""}
    ${o.next_action?`<div class="desc mt2">Agli karwai: ${esc(o.next_action)}</div>`:""}</div>
  <div class="acts">
    <select aria-label="${esc(o.brand)} ka status" data-fkey="out-status-${numId(o.id)}" data-act="setOutreachStatus" data-ev="change" data-args='[${numId(o.id)},"$value"]' class="wauto">
      ${OUT_ORDER.map(k=>`<option value="${k}"${o.status===k?" selected":""}>${OUT_LABEL[k]}</option>`).join("")}
    </select>
    <button type="button" class="plain" data-act="editOutreachDate" data-ev="click" data-args='[${numId(o.id)}]'>DM ki tareekh badlo</button>
    <button type="button" class="plain" data-act="editOutreachNote" data-ev="click" data-args='[${numId(o.id)}]'>Note likho</button>
    <button type="button" class="plain" data-fkey="out-del-${numId(o.id)}" data-act="delOutreach" data-ev="click" data-args='[${numId(o.id)}]'>Delete</button></div></div>`;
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
  setCount("o-count",shownOut.length+" / "+plural(outreach.length,"brand","brands")+" dikh rahe hain"+(list.length>shownOut.length?", search ya filter se baqi dhundo":""));
  el.innerHTML=list.length?shownOut.map(outreachHTML).join(""):
    outreach.length?'<div class="empty"><b>Is search ya filter par kuch nahi mila.</b> Search saaf karo ya filter "Sab status" par kar do.</div>':
    '<div class="empty"><b>Abhi koi brand nahi hai.</b> Upar se pehla brand add karo, jisay aaj DM bheja hai.</div>';
  renderInbox();
}
async function editOutreachNote(id){const o=outreach.find(x=>x.id===id);if(!o)return;
  const issue=await askPrompt(o.brand+" ki website ka asal masla",o.website_issue||"");if(issue===null)return;
  const note=await askPrompt("Note (jo yaad rakhna hai)",o.note||"");if(note===null)return;
  const reply=await askPrompt("Jawab aya to kya kaha",o.reply||"");if(reply===null)return;
  const next=await askPrompt("Agli karwai",o.next_action||"");if(next===null)return;
  /* Cycle 15 (416): lambi baat chup chaap kat-ti nahi, saaf mana hai */
  if(charCount(preserveText(issue))>1000||charCount(preserveText(note))>1000||charCount(preserveText(reply))>1000||charCount(preserveText(next))>500) /* Cycle 32 (799) */ /* Cycle 18 (490) */
    return toast("Website ka masla, note aur jawab 1,000 aur agli karwai 500 characters ke andar rakho, kuch save nahi hua");
  if([issue,note,reply,next].some(hasBadChars)) /* Cycle 36 (878) */
    return toast("In mein chhupay control harf hain, saada text paste karo, kuch save nahi hua");
  const before=JSON.parse(JSON.stringify(o));
  o.website_issue=preserveText(issue);o.note=preserveText(note); /* Cycle 32 (799) */
  o.reply=preserveText(reply);o.next_action=preserveText(next);
  if(!store.set("sm-outreach",outreach)){Object.assign(o,before);return;}
  renderOutreach();renderDash();toast("Note save ho gaya");}
async function cycleOutreach(id){const o=outreach.find(x=>x.id===id);if(!o)return toast("Ye brand ab nahi mila");
  const before=JSON.parse(JSON.stringify(o));
  const today=karachiDate(); /* Cycle 21 (562) */
  let next;
  if(o.status==="closed"){
    if(!(await askConfirm(o.brand+" band hai. Dobara DM bhej kar nayi koshish shuru kar dein? Tareekhein nayi koshish ki ho jayengi, purani tareekhein nahi rahengi.")))return; /* Cycle 17 (470) */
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
  const o=outreach.find(x=>x.id===id);if(!o)return toast("Ye brand ab nahi mila");
  if(!OUT_ORDER.includes(status)||o.status===status){renderOutreach();return;}
  const before=JSON.parse(JSON.stringify(o));
  const today=karachiDate(); /* Cycle 21 (562) */
  const wasClosed=o.status==="closed";
  if(o.status==="closed"&&status==="sent"
    &&!(await askConfirm(o.brand+" band tha. Dobara DM bhej kar nayi koshish shuru kar dein? Tareekhein nayi koshish ki ho jayengi."))){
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
  const val=await askPrompt(o.brand+" ko DM kis tareekh ko gaya tha? Is tarah likho: 2026-12-09",o.date);
  if(val===null)return;
  const ds=val.trim();
  if(!validDate(ds))return toast("Tareekh sahi likho, maslan 2026-12-09");
  if(ds>karachiDate())return toast("DM ki tareekh mustaqbil ki nahi ho sakti"); /* Cycle 21 (562) */
  /* Cycle 21 (561): DM tareekh follow-up/jawab se aagay nahi jati */
  const laterDates=o.statusDates?Object.entries(o.statusDates).filter(([k,v])=>k!=="sent"&&validDate(v)).map(([,v])=>v):[];
  if(laterDates.some(v=>ds>v))return toast("DM ki tareekh follow-up ya jawab wali tareekh se pehle ki rakho");
  const before=JSON.parse(JSON.stringify(o));
  o.date=ds;
  if(!o.statusDates||typeof o.statusDates!=="object")o.statusDates={};
  o.statusDates.sent=ds;
  if(o.status==="sent")o.statusDate=ds;
  if(!store.set("sm-outreach",outreach)){Object.assign(o,before);return;}
  renderOutreach();renderDash();
  toast(o.brand+" ki DM tareekh "+ds+" ho gayi, follow-up ka hisaab isi se hoga");
}
function delOutreach(id){const i=outreach.findIndex(x=>x.id===id);if(i<0)return;
  const removed=outreach[i];outreach.splice(i,1);
  if(!store.set("sm-outreach",outreach)){outreach.splice(i,0,removed);return;}
  preserveFocus(()=>{renderOutreach();renderDash();});
  toast("Brand delete ho gaya",()=>{outreach.splice(Math.min(i,outreach.length),0,removed);
    if(store.set("sm-outreach",outreach)){renderOutreach();renderDash();}});}

// ---- Unified inbox (140): comments/DM aik jagah ----
function renderInboxAccountSelect(keep){
  const sel=document.getElementById("in-account");if(!sel)return;
  const plat=document.getElementById("in-platform").value;
  const cur=keep?sel.value:"";
  const accounts=accountsForPlatform(plat);
  if(cur&&!accounts.includes(cur))accounts.push(cur);
  sel.innerHTML='<option value="">Account chuna nahi</option>'
    +accounts.map(h=>`<option value="${esc(h)}">${esc(h)}</option>`).join("");
  sel.value=cur&&accounts.includes(cur)?cur:(accounts.includes(defaultAccountFor(plat))?defaultAccountFor(plat):"");
}
window.__renderInboxAccount=renderInboxAccountSelect;
function addInbox(){
  const msgEl=document.getElementById("in-message");
  const message=msgEl.value; /* Cycle 32 (799) */
  if(!hasVisible(message))return toast("Message likho, kya kaha unho ne"); /* Cycle 30 (753) */
  if(charCount(message)>5000||charCount(document.getElementById("in-sender").value.trim())>120) /* Cycle 18 (490) */
    return toast("Message 5,000 aur bhejne walay ka naam 120 characters ke andar rakho"); /* Cycle 14 (384) */
  if(hasBadChars(message)||hasBadChars(document.getElementById("in-sender").value)) /* Cycle 36 (878) */
    return toast("Message ya naam mein chhupay control harf hain, saada text paste karo");
  const inAccount=(document.getElementById("in-account")||{}).value||"";
  if(charCount(inAccount)>120) /* Cycle 18 (490) */return toast("Account 120 characters ke andar rakho");
  /* Cycle 37 (905): sender/account wahi shakl jo backend maanta
     hai, warna local save hokar sync gir jata tha */
  const senderVal=document.getElementById("in-sender").value.trim();
  if(senderVal&&(linkLikeAccount(senderVal)||/^@+$/.test(senderVal)||invisibleHandle(senderVal)
      ||(senderVal.startsWith("@")&&badHandleShape(senderVal))))
    return toast("Bhejne wala sirf naam ya @handle likho, poora link ya sirf @ nahi");
  if(inAccount.trim()&&(linkLikeAccount(inAccount)||badHandleShape(inAccount)||/^@+$/.test(inAccount.trim())||invisibleHandle(inAccount)))
    return toast("Account sirf username likho, link ya sirf @ nahi");
  if(inbox.length>=5000)return toast("Inbox 5,000 messages ki had par hai, pehle kuch puranay hatao"); /* Cycle 34 (853) */
  inbox.unshift({id:uid(),platform:document.getElementById("in-platform").value,
    account:inAccount,sender:document.getElementById("in-sender").value.trim(),
    message:message,reply:"",status:"new",received_at:karachiDate()}); /* Cycle 21 (562) */
  if(!store.set("sm-inbox",inbox)){inbox.shift();return;}
  msgEl.value="";document.getElementById("in-sender").value="";
  renderInbox();renderNavCounts();toast("Inbox mein add ho gaya");
}
function renderInbox(){
  const el=document.getElementById("inbox-list");if(!el)return;
  const f=(document.getElementById("in-filter")||{}).value||"";
  const q=searchFold(((document.getElementById("in-search")||{}).value||"").trim()); /* Cycle 26 (682) */
  const list=inbox.filter(x=>(!f||x.status===f)
    &&(!q||searchFold([x.platform,x.account,x.sender,x.message,x.reply,INBOX_LABEL[x.status]||"",x.received_at||""]
      .join(" ")) /* Cycle 32 (811) */.includes(q) /* Cycle 26 (682) */)); /* Cycle 18 (492) */
  const fresh=inbox.filter(x=>x.status==="new").length;
  const shownIn=list.slice(0,200); /* Cycle 34 (853) */
  setCount("in-count",shownIn.length+" / "+plural(inbox.length,"message","messages")
    +(fresh?", "+fresh+" naya hai":"")+(list.length>shownIn.length?", search ya filter se baqi dhundo":""));
  el.innerHTML=list.length?shownIn.map(x=>`<div class="item"><div class="main">
    <div class="meta"><span>${esc(x.platform)}${x.account?" — "+esc(x.account):""}</span>${x.sender?`<span>${esc(x.sender)}</span>`:""}
    <span>${esc(x.received_at)}</span><span class="badge ${x.status==="replied"?"posted":x.status==="closed"?"closed":"ready"}">${INBOX_LABEL[x.status]||esc(x.status)}</span></div>
    <div class="text">${esc(x.message)}</div>
    ${x.reply?`<div class="desc mt2">Mera jawab: ${esc(x.reply)}</div>`:""}</div>
    <div class="acts">
      <button type="button" class="plain" data-act="cycleInbox" data-ev="click" data-args='[${numId(x.id)}]'>Status badlo</button>
      <button type="button" class="plain" data-act="replyInbox" data-ev="click" data-args='[${numId(x.id)}]'>Jawab likho</button>
      <button type="button" class="plain" data-act="editInboxAccount" data-ev="click" data-args='[${numId(x.id)}]'>Account badlo</button>
      <button type="button" class="plain" data-act="delInbox" data-ev="click" data-args='[${numId(x.id)}]'>Delete</button>
    </div></div>`).join("")
    :inbox.length?'<div class="empty"><b>Is search ya filter par kuch nahi mila.</b> Search saaf karo ya filter "Sab haal" kar do.</div>'
    :'<div class="empty"><b>Inbox khali hai.</b> Jo comment ya DM aye, upar likh do, jawab yahin se track hoga.</div>';
}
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
  const reply=await askPrompt("Jawab likho (copy karke app mein bhej dena)",x.reply||"");
  if(reply===null)return;
  if(charCount(preserveText(reply))>5000) /* Cycle 32 (799) */ /* Cycle 18 (490) */return toast("Jawab 5,000 characters ke andar rakho, kuch save nahi hua"); /* Cycle 15 (416) */
  if(hasBadChars(reply))return toast("Jawab mein chhupay control harf hain, saada text paste karo, kuch save nahi hua"); /* Cycle 36 (878) */
  const before={reply:x.reply,status:x.status};
  x.reply=preserveText(reply); /* Cycle 32 (799) */
  if(x.reply)x.status="replied";
  else if(x.status==="replied")x.status="read"; /* Cycle 24 (644): jawab saaf ho to haal bhi sach par wapis */
  if(!store.set("sm-inbox",inbox)){x.reply=before.reply;x.status=before.status;return;}
  renderInbox();renderNavCounts();
  if(x.reply)copyText(x.reply,"Jawab save aur copy ho gaya, app mein paste kar do");
  else toast("Jawab saaf ho gaya");
}
async function editInboxAccount(id){
  const x=inbox.find(y=>y.id===id);if(!x)return;
  const accounts=accountsForPlatform(x.platform);
  const val=await askPrompt(x.platform+" ka konsa account? List: "+accounts.join(", "),x.account||defaultAccountFor(x.platform));
  if(val===null)return;
  if(charCount(val.trim())>120) /* Cycle 18 (490) */return toast("Account 120 characters ke andar rakho");
  if(hasBadChars(val)||linkLikeAccount(val.trim())||badHandleShape(val.trim())
      ||/^@+$/.test(val.trim())||invisibleHandle(val)) /* Cycle 36 (878) + Cycle 37 (905) */
    return toast("Account sirf username likho, link, sirf @ ya chhupay harf nahi");
  const before=x.account;x.account=val.trim();
  if(!store.set("sm-inbox",inbox)){x.account=before;return;}
  renderInbox();toast("Account save ho gaya");
}
function delInbox(id){
  const i=inbox.findIndex(y=>y.id===id);if(i<0)return;
  const removed=inbox[i];inbox.splice(i,1);
  if(!store.set("sm-inbox",inbox)){inbox.splice(i,0,removed);return;}
  preserveFocus(()=>{renderInbox();renderNavCounts();});
  toast("Message delete ho gaya",()=>{inbox.splice(Math.min(i,inbox.length),0,removed);
    if(store.set("sm-inbox",inbox)){renderInbox();renderNavCounts();}});
}

// ---- Analytics: har platform ka card, tafseel, muqabla ----
// Data abhi manual record + backend stats se ata hai. Live number MCP/BulkPublish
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
  if(!g)return '<span class="lbl">growth ke liye doosra record chahiye</span>';
  if(g.diff>0)return `<span class="an-up">+${fmtNum(g.diff)}${g.pct!==null?" ("+g.pct+"%)":""}</span> pichlay record se`;
  if(g.diff<0)return `<span class="an-down">-${fmtNum(Math.abs(g.diff))}${g.pct!==null?" ("+g.pct+"%)":""}</span> pichlay record se`;
  return "pichlay record jaisa hi";
}
function sparkline(series,color){
  if(series.length<2)return "";
  /* Cycle 31 (792): sparkline aakhri 60 record par hai, hazaaron
     points ki polyline mobile par nahi banti */
  const vals=series.slice(-60).map(x=>x.followers),max=Math.max.apply(null,vals),min=Math.min.apply(null,vals);
  const w=160,h=36,span=(max-min)||1;
  const pts=vals.map((v,i)=>Math.round(i/(vals.length-1)*w)+","+(h-3-Math.round((v-min)/span*(h-6)))).join(" ");
  return `<svg class="spark" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Followers ka graph, ${fmtNum(vals[0])} se ${fmtNum(vals[vals.length-1])} tak"><polyline points="${pts}" fill="none" stroke="${esc(color||"var(--color-accent)")}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}
function renderAnalytics(){
  const rows=statsInRange();
  const cardsEl=document.getElementById("an-cards"),totEl=document.getElementById("an-totals"),
        detEl=document.getElementById("an-detail"),cmpEl=document.getElementById("an-compare");
  if(!cardsEl)return;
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
  /* Cycle 30 (760): platform-kul aur named accounts dono hon to
     kul ginati do dafa nahi hoti */
  const namedPlats=new Set(data.filter(x=>x.latest&&!x.stale&&x.account).map(x=>x.def.name));
  const withData=data.filter(x=>x.latest&&!x.stale&&(x.account||!namedPlats.has(x.def.name)));
  const staleCount=data.filter(x=>x.stale).length;
  const tot=k=>withData.reduce((n,x)=>n+(+x.latest[k]||0),0);
  totEl.innerHTML=`
    <div><div class="n">${fmtNum(tot("followers"))}</div><div class="l">Kul followers, ${withData.length} accounts/platforms par</div></div>
    <div><div class="n">${fmtNum(tot("reach"))}</div><div class="l">Kul reach, aakhri record se${analyticsRange?", pichlay "+analyticsRange+" din ke record":""}</div></div>
    <div><div class="n">${fmtNum(tot("engagement"))}</div><div class="l">Kul engagement, aakhri record se</div></div>
    <div><div class="n">${fmtNum(tot("posts_count"))}</div><div class="l">Posts, aakhri record se</div></div>`
    +(staleCount?`<div><div class="n">${staleCount}</div><div class="l">Purana record range se bahar hai, neeche label ke saath hai, kul mein nahi gina</div></div>`:"");
  cardsEl.innerHTML=data.map(({def,account,key,series,latest,growth,stale})=>{
    const sel=analyticsPlatform===key;
    if(!latest)return `<button type="button" class="an-card" aria-pressed="${sel}" data-act="selectAnalyticsPlatform" data-ev="click" data-args='["${escArg(key)}"]'>
      <span class="pname">${esc(def.name)}${account?" — "+esc(account):""}</span>
      <span class="nodata dblock">Abhi koi record nahi. Card dabao, phir neeche pehla number likho.</span></button>`;
    const rate=latest.reach>0?Math.round(latest.engagement/latest.reach*1000)/10:null;
    return `<button type="button" class="an-card" aria-pressed="${sel}" data-act="selectAnalyticsPlatform" data-ev="click" data-args='["${escArg(key)}"]'>
      <span class="pname">${esc(def.name)}${account?" — "+esc(account):""}</span>
      <span class="big dblock">${fmtNum(latest.followers)}</span>
      <span class="lbl">followers · ${growthHTML(growth)}</span>
      <span class="mini"><span>Reach <b>${fmtNum(latest.reach)}</b></span><span>Engagement <b>${fmtNum(latest.engagement)}</b>${rate!==null?" ("+rate+"%)":""}</span><span>Posts <b>${fmtNum(latest.posts_count)}</b></span></span>
      ${sparkline(series,def.color)}
      <span class="lbl lbl-block">${stale?"Purana record, range se pehle ka hai: ":"Aakhri record "}${esc(latest.date)}${latest.source&&latest.source!=="manual"?" · "+esc(latest.source):""}${stale?". Naya number likho to taaza ho jayega":""}</span>
    </button>`;
  }).join("");
  // Tafseel: chuna hua platform, waqt ke saath chart
  const chosen=data.find(x=>x.key===analyticsPlatform);
  if(chosen&&chosen.latest&&chosen.stale){
    detEl.innerHTML=`<div class="panel an-detail">
      <div class="title an-title">${esc(chosen.def.name)}${chosen.account?" — "+esc(chosen.account):""} ki tafseel</div>
      <p class="sub an-sub">Purana record hai, ${esc(chosen.latest.date)} ka, is range se pehle ka. ${fmtNum(chosen.latest.followers)} followers thay tab. Naya number likho to growth aur chart taaza ho jayenge.</p>
      <div class="emptyact"><button type="button" class="btn" data-act="focusStatForm" data-ev="click" data-args='["${escArg(chosen.def.name)}"]'>Naya record likho</button></div></div>`;
  }else if(chosen&&chosen.latest){
    const detailSeries=chosen.series.slice(-60); /* Cycle 30 (771): hazaaron column nahi bantay */
    const max=Math.max.apply(null,detailSeries.map(x=>x.followers).concat([1]));
    detEl.innerHTML=`<div class="panel an-detail">
      <div class="title an-title">${esc(chosen.def.name)}${chosen.account?" — "+esc(chosen.account):""} ki tafseel</div>
      <p class="sub an-sub">${fmtNum(chosen.latest.followers)} followers, ${growthHTML(chosen.growth)}. Reach ${fmtNum(chosen.latest.reach)}, engagement ${fmtNum(chosen.latest.engagement)}, posts ${fmtNum(chosen.latest.posts_count)}.</p>
      ${chosen.series.length>60?`<p class="sub an-sub">Chart mein aakhri 60 record hain, kul ${chosen.series.length} record hain.</p>`:""}
      <div class="chart" role="img" aria-label="${esc(chosen.def.name)} followers chart: ${detailSeries.map(x=>esc(x.date)+" "+fmtNum(x.followers)).join(", ")}">
      ${detailSeries.map(x=>`<div class="col"><span class="v">${fmtNum(x.followers)}</span><i data-dyn="height:${Math.max(3,Math.round(x.followers/max*88))}px;background:${esc(chosen.def.color)}"></i><span class="k">${esc(x.date.slice(5))}</span></div>`).join("")}
      </div></div>`;
  }else if(chosen){
    detEl.innerHTML=`<div class="empty an-detail"><b>${esc(chosen.def.name)} ka abhi koi record nahi.</b> Pehla number likho, card aur chart yahin ban jayenge.
      <div class="emptyact"><button type="button" class="btn" data-act="focusStatForm" data-ev="click" data-args='["${escArg(chosen.def.name)}"]'>Pehla record add karo</button></div></div>`;
  }else detEl.innerHTML="";
  // Muqabla table: followers ke hisaab se
  const sorted=data.slice().sort((a,b)=>(b.latest?b.latest.followers:-1)-(a.latest?a.latest.followers:-1));
  cmpEl.innerHTML=data.some(x=>x.latest)?`<table class="an-table"><thead><tr>
    <th>Platform</th><th class="num">Followers</th><th class="num">Growth</th><th class="num">Reach</th>
    <th class="num">Engagement</th><th class="num">Engagement %</th><th class="num">Posts</th><th>Aakhri record</th></tr></thead>
    <tbody>${sorted.map(({def,account,key,latest,growth,stale})=>latest?`<tr class="${analyticsPlatform===key?"sel":""}">
      <td><button type="button" class="plain" data-act="selectAnalyticsPlatform" data-ev="click" data-args='["${escArg(key)}"]'>${esc(def.name)}${account?" — "+esc(account):""}</button></td>
      <td class="num">${fmtNum(latest.followers)}</td>
      <td class="num">${growth?(growth.diff>0?`<span class="an-up">+${fmtNum(growth.diff)}</span>`:growth.diff<0?`<span class="an-down">-${fmtNum(Math.abs(growth.diff))}</span>`:"0"):"—"}</td>
      <td class="num">${fmtNum(latest.reach)}</td><td class="num">${fmtNum(latest.engagement)}</td>
      <td class="num">${latest.reach>0?Math.round(latest.engagement/latest.reach*1000)/10+"%":"—"}</td>
      <td class="num">${fmtNum(latest.posts_count)}</td><td>${esc(latest.date)}${stale?" (purana record)":""}</td></tr>`:
      `<tr><td><button type="button" class="plain" data-act="selectAnalyticsPlatform" data-ev="click" data-args='["${escArg(key)}"]'>${esc(def.name)}${account?" — "+esc(account):""}</button></td>
      <td class="num muted-cell" colspan="7">koi record nahi</td></tr>`).join("")}</tbody></table>`:
    '<div class="empty"><b>Abhi kisi platform ka number nahi hai.</b> Pehla record add karo, muqabla yahin ban jayega.<div class="emptyact"><button type="button" class="btn" data-act="focusStatForm" data-ev="click" data-args=\'[\"Instagram\"]\'>Pehla record add karo</button></div></div>';
}
function renderAnalyticsAccountSelect(keep){
  const sel=document.getElementById("a-account");if(!sel||sel.tagName!=="SELECT")return;
  const plat=document.getElementById("a-platform").value;
  const cur=keep?sel.value:"";
  const accounts=accountsForPlatform(plat);
  stats.filter(x=>x.platform===plat&&x.account).forEach(x=>{
    if(!accounts.some(h=>normHandle(h)===normHandle(x.account)))accounts.push(x.account);});
  if(cur&&!accounts.includes(cur))accounts.push(cur);
  sel.innerHTML='<option value="">Account chuna nahi (platform kul)</option>'
    +accounts.map(h=>`<option value="${esc(h)}">${esc(h)}</option>`).join("");
  sel.value=cur&&accounts.includes(cur)?cur:(accounts.includes(defaultAccountFor(plat))?defaultAccountFor(plat):"");
}
window.__renderAnalyticsAccount=renderAnalyticsAccountSelect;
function focusStatForm(platform){
  const sel=document.getElementById("a-platform");if(sel)sel.value=platform;
  renderAnalyticsAccountSelect(false);
  const f=document.getElementById("a-followers");
  if(f){f.scrollIntoView({behavior:"smooth",block:"center"});f.focus({preventScroll:true});}
}
function exportAnalyticsCSV(){
  const rows=statsInRange().slice().sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:a.platform.localeCompare(b.platform)); /* Cycle 18 (491) */
  if(!rows.length)return toast("Export ke liye pehle aik record add karo");
  // Cycle 9 (264): account '=...' se shuru ho to spreadsheet formula
  // ban jata tha, csvCell wali rok yahan bhi hai
  const csv=["\uFEFFdate,platform,account,followers,reach,engagement,posts,source", /* Cycle 35 (867): Excel Urdu sahi parhta hai */
    ...rows.map(r=>[r.date,r.platform,r.account||"",r.followers,r.reach,r.engagement,r.posts_count,r.source||"manual"].map(csvCell).join(","))].join("\n")+"\n";
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));
  a.download="omnisocial-analytics.csv";a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  toast(rows.length+" records CSV mein export ho gaye");
}
async function refreshLiveAnalytics(btn){return withBusy(btn,()=>refreshLiveAnalyticsInner());}
async function refreshLiveAnalyticsInner(){
  if(typeof backend==="undefined"||!backend.token)
    return toast("Live data ke liye pehle Library mein backend login karo. Social accounts MCP/BulkPublish se connect hon ge tab asal number ayega, abhi manual record hai");
  try{
    const data=await beFetch("/api/analytics/refresh",{method:"POST",body:"{}"});
    if(!data.ok){toast(data.message||"Live analytics abhi connect nahi hai");return;}
    toast("Live data aa gaya: "+(data.saved||[]).join(", ")+". Library se server wala data lao to yahan nazar ayega");
  }catch(e){toast(e.message);}
}

function renderStats(){
  const el=document.getElementById("stats");
  renderAnalytics();
  if(!stats.length){el.innerHTML='<div class="empty"><b>Abhi koi record nahi.</b> Upar kisi platform ka card dabao ya pehla number likh kar save karo, growth yahin nazar ayegi.<div class="emptyact"><button type="button" class="btn" data-act="focusStatForm" data-ev="click" data-args=\'[\"Instagram\"]\'>Pehla record add karo</button></div></div>';setCount("a-count","");renderNavCounts();return;}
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
  setCount("a-count",shownRows.length+" / "+plural(stats.length,"record","records")+" dikh rahe hain"+(rows.length>shownRows.length?", search ya filter se baqi dhundo":""));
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
    const growth=diff===null?"":diff>0?`, pichlay record se <span class="ok">${diff.toLocaleString("en")} zyada</span>`:diff<0?`, pichlay record se <span data-dyn="color:var(--color-danger)">${Math.abs(diff).toLocaleString("en")} kam</span>`:", pichlay record jaisa hi";
    return `<div class="item"><div class="main">
    <div class="meta"><span>${esc(s.date)}</span><span>${esc(s.platform)}</span>${s.account?`<span>${esc(s.account)}</span>`:""}${s.source&&s.source!=="manual"?`<span>${esc(s.source)}</span>`:""}</div>
    <div class="text"><b class="fwmed">${Number(s.followers).toLocaleString("en")}</b> followers, reach ${Number(s.reach).toLocaleString("en")}, engagement ${Number(s.engagement||0).toLocaleString("en")}, posts ${Number(s.posts_count||0).toLocaleString("en")}${growth}</div>
    <div class="bar mw420" role="img" aria-label="${esc(s.platform)} followers ${Number(s.followers).toLocaleString("en")}"><i data-dyn="width:${Math.max(0,Math.min(100,Math.round((+s.followers||0)/max*100)))}%"></i></div>
  </div><div class="acts"><button type="button" class="plain" data-act="editStat" data-ev="click" data-args='[${idx}]'>Theek karo</button><button type="button" class="plain" data-fkey="stat-del-${idx}" data-act="delStat" data-ev="click" data-args='[${idx}]'>Delete</button></div></div>`;}).join(""):
    '<div class="empty"><b>Yahan kuch nahi mila.</b> Search ya filter badal kar dekho.</div>';
  renderNavCounts();
}
function delStat(idx){const removed=stats[idx];if(!removed)return;
  stats.splice(idx,1);
  if(!store.set("sm-stats",stats)){stats.splice(idx,0,removed);return;}
  preserveFocus(()=>{renderStats();renderDash();});
  toast("Record delete ho gaya",()=>{stats.splice(Math.min(idx,stats.length),0,removed);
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
  toast("Record form mein aa gaya, number theek karke Save dabao");}
let editingStatKey=null; /* Cycle 13 (359) */
async function addStat(){
  const fEl=document.getElementById("a-followers"),rEl=document.getElementById("a-reach"),
        eEl=document.getElementById("a-engagement"),pEl=document.getElementById("a-posts");
  const fRaw=fEl.value.trim(),rRaw=rEl.value.trim(),eRaw=eEl.value.trim(),pcRaw=pEl.value.trim(); /* Cycle 39 (946) */
  /* Cycle 39 (946): 1,000 aur 12.5k bhi asal number hain */
  const num39=v=>{const n=_num(v);return Number.isFinite(n)&&n>=0&&Number.isInteger(n)?String(n):null;};
  const f=num39(fRaw),r=rRaw===""?"":num39(rRaw),e=eRaw===""?"":num39(eRaw),pc=pcRaw===""?"":num39(pcRaw);
  if(f===null)return toast("Followers poora number likho, maslan 1200, 1,200 ya 12.5k");
  for(const [v,label] of [[r,"Reach"],[e,"Engagement"],[pc,"Posts"]])
    if(v===null)return toast(label+" poora number likho, maslan 1200, 1,200 ya 12.5k");
  const plat=document.getElementById("a-platform").value;
  const today=document.getElementById("a-date").value||karachiDate(); /* Cycle 21 (562) */
  if(!validDate(today))return toast("Tareekh sahi likho");
  // Cycle 9 (265): mustaqbil ka record latest ban jata tha, be-had bara
  // number sync par girta tha
  if(today>karachiDate())return toast("Tareekh mustaqbil ki hai, aaj ya pehle ki likho");
  if(+f>1000000000000||+(r||0)>1000000000000||+(e||0)>1000000000000||+(pc||0)>1000000000)
    return toast("Number bohat bara hai, dobara check karo");
  const account=document.getElementById("a-account").value.trim();
  if(charCount(account)>120) /* Cycle 18 (490) */return toast("Account 120 characters ke andar rakho"); /* Cycle 14 (380/384) */
  if(hasBadChars(account)||linkLikeAccount(account)||badHandleShape(account)
      ||/^@+$/.test(account)||invisibleHandle(account)) /* Cycle 36 (878) + Cycle 37 (905) */
    return toast("Account sirf username likho, link, sirf @ ya chhupay harf nahi");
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
  if(existing<0&&stats.length>=5000){stats=snapshot;return toast("Records 5,000 ki had par hain, pehle kuch puranay hatao");}
  if(existing>=0){
    if(!(await askConfirm(plat+" ka "+today+" wala record pehle se hai ("+Number(stats[existing].followers).toLocaleString("en")+" followers). Usay is naye number se badal dein?"))){stats=snapshot;return;}
    const old=stats[existing];
    stats[existing]={date:today,platform:plat,account:account,followers:+f,
      reach:r===""?old.reach:+r,engagement:e===""?(old.engagement||0):+e,
      posts_count:pc===""?(old.posts_count||0):+pc,source:"manual"};
  }else stats.push({date:today,platform:plat,account:account,followers:+f,reach:+(r||0),engagement:+(e||0),posts_count:+(pc||0),source:"manual"});
  if(!store.set("sm-stats",stats)){stats=snapshot;return;}
  editingStatKey=null;
  fEl.value="";rEl.value="";eEl.value="";pEl.value="";
  analyticsPlatform=plat+"|"+account;renderStats();renderDash();
  toast(existing>=0?"Record update ho gaya":"Record save ho gaya");
}
function renderBio(){const el=document.getElementById("bio-list");
  el.innerHTML=(bio.length?bio.slice(0,200).map((b,i)=> /* Cycle 34 (853) */`<div class="item"><div class="main">
    <div class="title">${esc(b.name)}</div><div class="desc">${safeBioUrl(b.url)?`<a href="${esc(safeBioUrl(b.url))}"${/^https?:/.test(safeBioUrl(b.url))?' target="_blank" rel="noopener noreferrer"':""}>${esc(b.url)}</a>`:esc(b.url)}</div></div>
    <div class="acts"><button type="button" class="plain" aria-label="Upar karo" data-act="moveBio" data-ev="click" data-args='[${i},-1]'>↑</button>
    <button type="button" class="plain" aria-label="Neeche karo" data-act="moveBio" data-ev="click" data-args='[${i},1]'>↓</button>
    <button type="button" class="plain" data-act="editBio" data-ev="click" data-args='[${i}]'>Edit</button>
    <button type="button" class="plain" data-act="copyBioLink" data-ev="click" data-args='[${i}]'>Copy</button>
    <button type="button" class="plain" data-act="delBio" data-ev="click" data-args='[${i}]'>Delete</button></div></div>`).join(""):
    '<div class="empty"><b>Abhi koi link nahi.</b> Portfolio ka link pehle add karo, wahi sab se zyada kaam ata hai.</div>')+(bio.length>200?'<div class="empty">Pehle 200 links dikh rahe hain, kul '+bio.length+' hain.</div>':"");} /* Cycle 34 (853) */
function addBio(){
  const nameEl=document.getElementById("bio-name"),urlEl=document.getElementById("bio-url");
  const name=nameEl.value.trim(),url=urlEl.value.trim();
  if(!name||!url)return toast("Naam aur link dono likho");
  if(hasBadChars(name))return toast("Naam mein chhupay control harf hain, saada text likho"); /* Cycle 36 (878) */
  if(charCount(name)>120) /* Cycle 18 (490) + Cycle 24 (645): had har jagah 120 hai */return toast("Naam 120 characters ke andar rakho");
  if(url.length>500)return toast("Link 500 characters ke andar rakho"); /* Cycle 14 (384) */
  const clean=safeBioUrl(url); /* Cycle 39 (943) */
  if(!clean||clean.length>500)return toast("Link, email ya phone number sahi likho, 500 characters ke andar ho"); /* Cycle 28 (725) */
  const norm=u=>{try{const x=new URL(safeBioUrl(u));return x.protocol+"//"+x.host+x.pathname.replace(/\/$/,"")+x.search+x.hash;}catch(e){return safeBioUrl(u);}}; /* Cycle 26 (685) */
  if(bio.some(b=>norm(b.url)===norm(clean)))return toast("Ye link pehle se list mein hai, dobara nahi add kiya");
  if(bio.length>=5000)return toast("Links 5,000 ki had par hain, pehle kuch puranay hatao"); /* Cycle 34 (853) */
  bio.push({name:name,url:clean,sort:bio.reduce((m,b)=>Math.max(m,+b.sort||0),-1)+1}); /* Cycle 27 (704) */
  if(!store.set("sm-bio",bio)){bio.pop();return;}
  nameEl.value="";urlEl.value="";renderBio();renderLibrary();nameEl.focus();
  toast("Link add ho gaya");
}
async function editBio(i){
  const b=bio[i];if(!b)return;
  const name=await askPrompt("Link ka naam",b.name);if(name===null)return;
  const url=await askPrompt("Link ka address",b.url);if(url===null)return;
  if(!name.trim()||!url.trim())return toast("Naam aur link dono likho");
  if(hasBadChars(name))return toast("Naam mein chhupay control harf hain, saada text likho"); /* Cycle 36 (878) */
  if(charCount(name.trim())>120||charCount(url.trim())>500) /* Cycle 18 (490) + Cycle 24 (645) */return toast("Naam 120 aur link 500 characters ke andar rakho");
  const clean=safeBioUrl(url.trim()); /* Cycle 39 (943) */
  if(!clean||clean.length>500)return toast("Link, email ya phone number sahi likho, 500 characters ke andar ho"); /* Cycle 28 (725) */
  const norm=u=>{try{const x=new URL(safeBioUrl(u));return x.protocol+"//"+x.host+x.pathname.replace(/\/$/,"")+x.search+x.hash;}catch(e){return safeBioUrl(u);}}; /* Cycle 26 (685) */
  if(bio.some((x,j)=>j!==i&&norm(x.url)===norm(clean)))return toast("Ye link pehle se list mein hai");
  const before={name:b.name,url:b.url};
  b.name=name.trim();b.url=clean;
  if(!store.set("sm-bio",bio)){Object.assign(b,before);return;}
  renderBio();renderLibrary();toast("Link update ho gaya");
}
function moveBio(i,dir){
  const j=i+dir;if(j<0||j>=bio.length)return toast(dir<0?"Ye sab se upar hai":"Ye sab se neeche hai");
  const before=JSON.parse(JSON.stringify(bio));
  const t=bio[i];bio[i]=bio[j];bio[j]=t;
  bio.forEach((b,k)=>b.sort=k);
  if(!store.set("sm-bio",bio)){bio=before;renderBio();return;}
  preserveFocus(()=>{renderBio();renderLibrary();});
  toast("Order badal gaya");
}
function delBio(i){const removed=bio[i];if(!removed)return;bio.splice(i,1);
  if(!store.set("sm-bio",bio)){bio.splice(i,0,removed);return;}
  renderBio();renderLibrary();
  toast("Link delete ho gaya",()=>{bio.splice(Math.min(i,bio.length),0,removed);
    if(store.set("sm-bio",bio)){renderBio();renderLibrary();}});}
function copyBioLink(i){const b=bio[i];if(!b)return;
  const u=safeBioUrl(b.url);if(!u)return toast("Ye link sahi nahi hai, copy nahi kiya"); /* Cycle 39 (943) */
  copyText(u,"Link copy ho gaya");}
function copyBio(){
  const rows=bio.map(b=>({name:b.name,url:safeBioUrl(b.url)})).filter(b=>b.url); /* Cycle 39 (943) */
  if(!rows.length)return toast("Pehle sahi link add karo");
  copyText(rows.map(b=>b.name+": "+b.url).join("\n"),
    "Poori list copy ho gayi"+(rows.length<bio.length?". "+plural(bio.length-rows.length,"ghalat link","ghalat links")+" chor diye":""));
}
function exportData(){
  const a=document.createElement("a");
  let theme="";try{theme=localStorage.getItem("sm-theme")||""}catch(e){}
  /* Cycle 15 (412): apnay add kiye accounts, naam ki tabdeeli,
     queue waqt aur timezone bhi backup mein jatay hain */
  const extra={};["sm-custom-accounts","sm-account-overrides","sm-accounts-list","sm-queue-slots","sm-tz"].forEach(k=>{
    try{const v=localStorage.getItem(k);if(v!==null)extra[k]=JSON.parse(v);}catch(e){}});
  a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,exportedAt:new Date().toISOString(),posts:posts,notes:notes,stats:stats,outreach:outreach,connected:connected,bio:bio,customItems:customItems,mediaLinks:mediaLinks,inbox:inbox,employees:employees,assignees:assignees,extra:extra,settings:{theme:theme,backendUrl:backend.url||"",backendEmail:backend.email||""}},null,2)],{type:"application/json"}));
  a.download="omnisocial-backup-"+karachiDate()+".json";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);try{localStorage.setItem("sm-last-backup",karachiDate())}catch(e){}renderBackupNote();toast("Backup download ho gaya"); /* Cycle 24 (646): backup tareekh Karachi par hai */
}
function renderBackupNote(){const el=document.getElementById("backup-note");if(!el)return;
  let last="";try{last=localStorage.getItem("sm-last-backup")||""}catch(e){}
  el.textContent=!last?"Abhi tak backup nahi liya, aaj export kar lo.":
    daysSince(last)>=7?"Aakhri backup "+last+" ko tha, dobara export kar lo.":
    "Aakhri backup "+last+" ko liya tha.";}
function importData(input){
  const file=input.files[0];input.value="";
  if(!file)return;
  if(file.size>10485760)return toast("File bohat bari hai, 10 MB se chhoti backup file do");
  if(file.size===0)return toast("File khali hai, backup wali file do");
  file.text().then(async t=>{
    let d;try{d=JSON.parse(t)}catch(e){return toast("Ye backup file sahi nahi hai, JSON parha nahi gaya")}
    if(!d||typeof d!=="object"||Array.isArray(d))return toast("Ye backup file sahi nahi hai");
    if(d.version!==undefined&&d.version!==1)return toast("Ye backup nayi version ka hai, pehle tool update karo, import rok diya");
    const known=["posts","notes","stats","outreach","connected","bio","customItems","mediaLinks","inbox","employees","settings","extra"]; /* Cycle 15 (412) */
    if(!known.some(k=>k in d))return toast("Is file mein OmniSocial ka data nahi mila, import rok diya");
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
      ", "+plural(newCustom.length,"apna set","apnay set")+", "+plural(newMedia.length,"media link","media links")+
      ", "+plural(newInbox.length,"inbox message","inbox messages")+", "+plural(noteCount(newNotes),"note","notes")+
      ", "+plural(Object.keys(newConnected).length,"connected nishaan","connected nishaan")+".\nAbhi yahan: "+
      plural(posts.length,"post","posts")+", "+plural(outreach.length,"brand","brands")+
      ", "+plural(stats.length,"analytics record","analytics records")+", "+plural(bio.length,"bio link","bio links")+
      ", "+plural(customItems.length,"apna set","apnay set")+", "+plural(mediaLinks.length,"media link","media links")+
      ", "+plural(inbox.length,"inbox message","inbox messages")+", "+plural(noteCount(notes),"note","notes")+
      ", "+plural(Object.keys(connected).length,"connected nishaan","connected nishaan")+"."
    const rawCount=(v)=>Array.isArray(v)?v.length:0;
    const dropped=(rawCount(d.posts)-newPosts.length)+(rawCount(d.outreach)-newOutreach.length)
      +(rawCount(d.stats)-newStats.length)+(rawCount(d.bio)-newBio.length)
      +(rawCount(d.customItems)-newCustom.length)+(rawCount(d.mediaLinks)-newMedia.length)
      +(rawCount(d.inbox)-newInbox.length) /* Cycle 15 (412) */
      +(d.notes&&typeof d.notes==="object"&&!Array.isArray(d.notes)?Math.max(0,noteCount(d.notes)-noteCount(newNotes)):0)
      +(d.connected&&typeof d.connected==="object"&&!Array.isArray(d.connected)?Math.max(0,noteCount(d.connected)-Object.keys(newConnected).length):0); /* Cycle 31 (778) */
    if(!(await askConfirm(counts+(dropped?" "+plural(dropped,"record","records")+" kharab ya duplicate honay par skip ho jayenge.":"")+" Jo hisa backup mein hai sirf wahi badlega, baqi data waisa rahega. Pehle Library se export kar lena behtar hai. Import kar dein?")))return;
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
    if(Array.isArray(d.employees)){
      employees=sanitizeEmployees(d.employees);
      const okIds=new Set(employees.map(e=>e.id)),given=d.assignees&&typeof d.assignees==="object"&&!Array.isArray(d.assignees);
      const from=given?d.assignees:assignees;
      assignees={};
      Object.entries(from).forEach(([k,v])=>{if(/^\d+$/.test(k)&&okIds.has(+v))assignees[k]=+v;});}
    // Cycle 11 (312): settings tab lagti hain jab data save ho jaye.
    // Pehle save fail honay par bhi theme/backend badal jata tha aur
    // token saaf ho jata tha, purana data wapis anay ke bawajood.
    const applyImportSettings=()=>{
    if(d.settings&&typeof d.settings==="object"){
      if(d.settings.theme==="light"||d.settings.theme==="dark"){
        document.documentElement.dataset.theme=d.settings.theme;
        try{localStorage.setItem("sm-theme",d.settings.theme)}catch(e){}paintTheme();}
      if(typeof d.settings.backendUrl==="string"&&d.settings.backendUrl){
        // Cycle 9 (252): backup file se aya address jaanch kar lagta hai.
        // Address badlay to purana token saaf, warna kisi aur ki backup
        // file tumhara token us ke server ko bhej sakti thi.
        /* Cycle 13 (360): password/query/hash wala address backup
           se bhi nahi lagta, aur lamba address kat kar nahi lagta */
        let importedUrl="";try{const raw=d.settings.backendUrl.trim();const u=new URL(raw);
          if(raw.length<=500&&!u.username&&!u.password&&!u.search&&!u.hash
            &&(u.protocol==="https:"||["localhost","127.0.0.1","[::1]"].includes(u.hostname))) /* Cycle 31 (785) */
            importedUrl=raw.replace(/\/+$/,"").replace(/^http:\/\/\[::1\]/i,"http://127.0.0.1");}catch(e){} /* Scan fix: CSP [::1] rokta hai */
        if(importedUrl&&importedUrl!==(backend.url||"").replace(/\/+$/,"")){
          backend.token="";connections=[];myRole="";workspaceId=null;teamMembers=[];workspaces=[];auditLog=[];
          try{localStorage.removeItem("sm-sync-hashes");localStorage.removeItem("sm-backend-host");}catch(e){}
          backend.url=importedUrl;document.getElementById("be-url").value=backend.url;
          beStatus("Backup se backend address aya hai, pehle check karke dobara login karo: "+backend.url);
        }}
      if(typeof d.settings.backendEmail==="string"&&d.settings.backendEmail){
        /* Cycle 37 (912): backup wali email asal shakl mein ho tabhi
           lagti hai, kati/kharab email purani ko nahi badalti */
        const importedEmail=d.settings.backendEmail.trim().toLowerCase();
        const tld37=importedEmail.split("@").pop().split(".").pop();
        if(importedEmail.length<=254&&!/\s/.test(importedEmail)&&!hasBadChars(importedEmail)
            &&/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(importedEmail)
            &&(/^[a-z]{2,63}$/.test(tld37)||/^xn--[a-z0-9-]{2,59}$/.test(tld37))){
          backend.email=importedEmail; /* Cycle 21 (568) */
          document.getElementById("be-email").value=backend.email;
        }else beStatus("Backup wali email sahi shakl mein nahi thi, purani email waisi hi hai");
      }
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
    resetEditUI();resetComposerSettings();document.getElementById("p-text").value="";
    clearComposerDraftStorage();paintDraftState();
    renderAll();toast("Data import ho gaya: "+counts+(extraApplied?". Accounts aur queue waqt ke liye page refresh kar lo":"")); /* Cycle 15 (412) */
  }).catch(()=>toast("Import nahi ho saka, file dobara check karo"));
}
function updateCount(){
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
  el.textContent=n.toLocaleString("en")+" / "+lim.toLocaleString("en")+" characters, "+plat+(tagCount?", "+tagCount+" hashtags":"")+(n>lim?" — limit se zyada hai, chhota karo":"");
  el.style.color=n>lim?"var(--color-danger)":"";
  const bar=document.getElementById("p-bar");
  bar.style.width=Math.min(100,Math.round(n/lim*100))+"%";
  bar.classList.toggle("over",n>lim);document.getElementById("p-bar-wrap").setAttribute("aria-valuenow",Math.min(100,Math.round(n/lim*100)));
  const ring=document.getElementById("p-ring"),rv=document.getElementById("p-ring-val");
  if(ring&&rv){rv.style.strokeDashoffset=String(50.3*(1-Math.min(1,n/lim)));ring.classList.toggle("over",n>lim);}
  const info=pvInfo(plat),hint=document.getElementById("best-hint");
  if(hint)hint.textContent=plat+" ka aam acha waqt "+info.bestLabel+" hai, Pakistan time. Ye andaza hai, apnay analytics dekh kar badal lena. Best time wala button khud laga dega.";
  try{renderPlatformChips()}catch(e){}
}
async function addUtm(){const el=document.getElementById("p-text");
  /* Cycle 39 (948): www wala, markdown wala aur band qaus wala
     link bhi asal link hai, qaus link ka hisa ho to nahi kat-ta */
  const m=el.value.match(/(?:https?:\/\/|www\.)[^\s<>"']+/i);
  if(!m)return toast("Pehle caption mein link likho, phir UTM lagega");
  let rawLink=m[0].replace(/[.,!?;:'"]+$/,"");
  while(rawLink.endsWith(")")&&(rawLink.match(/\)/g)||[]).length>(rawLink.match(/\(/g)||[]).length)rawLink=rawLink.slice(0,-1);
  const source=(await askPrompt("UTM source, maslan instagram")||"").trim();
  if(!source)return;
  const mediumRaw=await askPrompt("UTM medium, maslan social");
  if(mediumRaw===null)return; /* Cycle 20 (536): cancel matlab cancel */
  const medium=mediumRaw.trim()||"social";
  const campaignRaw=await askPrompt("UTM campaign, maslan reel-launch");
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
  }catch(e){return toast("Link sahi nahi hai, pehle link theek karo");}
  el.value=el.value.replace(rawLink,tagged);
  el.dispatchEvent(new Event("input"));toast("UTM lag gaya");}
let previewPlatform=null;
const avatarTextColor=hex=>{const m=/^#([0-9a-f]{6})$/i.exec(String(hex||""));if(!m)return "#fff";
  const n=parseInt(m[1],16),lum=(0.2126*(n>>16&255)+0.7152*(n>>8&255)+0.0722*(n&255))/255;
  return lum>0.6?"#141415":"#fff";};
function loadMediaPreview(btn){const img=document.createElement("img");img.src=btn.dataset.url;
  img.alt="Post ki photo ka preview";img.loading="lazy";img.referrerPolicy="no-referrer";
  img.onerror=()=>btn.replaceWith(document.createTextNode("Photo load nahi hui, link check karo"));
  btn.replaceWith(img);}
const pvInfo=plat=>PLATFORM_DEFS.find(p=>p.name===plat)||PLATFORM_DEFS[0];
const pvTags=t=>esc(t).replace(/(^|[^\p{L}\p{N}_\/:.;#])(#(?=[\p{L}\p{N}_]*[\p{L}_])[\p{L}\p{N}_]+)/gu,'$1<span class="pv-tag">$2</span>'); /* Cycle 35 (856): URL/email wala # aur #123 hashtag nahi, lookbehind bhi nahi (purana Safari) */
function pvSpecific(plat,text){
  const first=(text||"").split("\n")[0]||"";
  const map={"YouTube":"<b>Title:</b> "+esc(sliceChars(first,100)||"pehli line title banegi") /* Cycle 32 (798) */+"<br>Thumbnail 1280x720 rakho, title 100 characters ke andar.",
    "Pinterest":"<b>Board:</b> pin kis board par jayegi ye Pinterest par chunna hoga.<br>Photo 1000x1500 (2:3) sab se theek chalti hai.",
    "Reddit":"<b>Subreddit:</b> post kis community mein jayegi ye Reddit par chunna hoga, har community ke apnay rule hain.",
    "Instagram":"<b>Photo/Reel:</b> 1080x1350 photo, reel 1080x1920. Pehla comment hashtags ke liye hai.",
    "TikTok":"<b>Video:</b> 1080x1920, pehlay 2 second mein baat saaf ho.",
    "LinkedIn Profile":"<b>Lehja:</b> kaam wali baat, pehli 2 line mein asal nukta, phir tafseel.",
    "X (Twitter)":"<b>Chhoti baat:</b> 280 characters, aik hi khayal, link akhir mein.",
    "WhatsApp Business":"<b>Status/Broadcast:</b> 1080x1920 status, broadcast mein har banday ko alag jata hai."};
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
  document.getElementById("pv-who").textContent=plat+" par aisa dikhega";
  const mh=document.getElementById("media-hint");
  if(mh)mh.textContent=MEDIA_SIZES[plat]?plat+" ke liye media size: "+MEDIA_SIZES[plat]+".":"";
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
      <span class="pv-platform">${esc(plat)}</span></div>
    <div>${text?pvTags(visible)+(cut?`<span class="pv-cut" title="Ye hissa limit se zyada hai">${pvTags(cut)}${textCount>lim+280?"…":""}</span>`:""):'<span class="placeholder">Caption likho, preview yahin banta jayega.</span>'}</div>
    ${pvSpecific(plat,text)}
    ${media?(/^data:image\//i.test(media)
      ?`<div class="pv-media-box mt3"><img src="${esc(media)}" alt="Post ki photo ka preview" class="pv-img"></div>` /* Cycle 15 (405): base64 ka poora text preview mein nahi chapta */
      :/\.(png|jpe?g|gif|webp|avif)(\?|#|$)/i.test(media)&&safeUrl(media).startsWith("https://")
      ?`<div class="pv-media-box mt3"><button type="button" class="ghost" data-url="${esc(safeUrl(media))}" data-act="loadMediaPreview" data-ev="click" data-args='["$this"]'>Photo preview load karo (bahar ke server se ayegi)</button></div>`
      :`<div class="pv-media-box mt3">Photo / video<br>${esc(/^data:/.test(media)?"Phone se lagi file, sirf is browser mein hai":media)}</div>`):""}
    ${comment?`<div class="pv-comment"><b>${esc(chosenAccount)}</b> ${pvTags(sliceChars(comment,500))}${charCount(comment)>500?"…":""}</div>`:""}
  </div>`;
  const mediaEl=document.getElementById("pv-media");mediaEl.hidden=true;mediaEl.textContent="";
  document.getElementById("pv-count").innerHTML=textCount.toLocaleString("en")+" / "+lim.toLocaleString("en")+" characters"+
    (textCount>lim?' <span class="pv-over">'+(textCount-lim).toLocaleString("en")+' zyada, kata hua hissa laal hai</span>':"");
  document.getElementById("pv-when").textContent=date?("Schedule: "+date+(time?" "+time:"")):"Date abhi nahi lagi";
  document.getElementById("pv-comment").textContent=comment?"Pehla comment preview mein hai":"";
}
function fillPlatformSelect(id,all){const el=document.getElementById(id);if(!el)return;const cur=el.value;
  el.innerHTML=(all?'<option value="">Sab platforms</option>':"")+PLATFORM_DEFS.map(p=>`<option>${esc(p.name)}</option>`).join("");
  if([...el.options].some(o=>o.value===cur))el.value=cur;}
["p-platform","a-platform","in-platform"].forEach(id=>fillPlatformSelect(id,false));
["q-platform","a-filter"].forEach(id=>fillPlatformSelect(id,true));
document.getElementById("pv-select").innerHTML=PLATFORM_DEFS.map(p=>`<option>${esc(p.name)}</option>`).join("");
document.getElementById("q-platform").innerHTML='<option value="">Sab platforms</option>'+PLATFORM_DEFS.map(p=>`<option>${esc(p.name)}</option>`).join("");
let showAllTimes=false;
function renderBestTimes(){
  const el=document.getElementById("best-times");if(!el)return;
  const sorted=PLATFORM_DEFS.slice().sort((a,b)=>(anyConnectedPlatform(b.name)?1:0)-(anyConnectedPlatform(a.name)?1:0));
  const rows=showAllTimes?sorted:sorted.slice(0,7);
  el.innerHTML=rows.map(p=>`<div><span>${esc(p.name)}${anyConnectedPlatform(p.name)?" — connected":""}</span><b>${esc(p.bestLabel)}</b></div>`).join("")
    +(PLATFORM_DEFS.length>7?`<button type="button" class="more-times" data-act="toggleAllTimes" data-ev="click">${showAllTimes?"Kam dikhao":"Baqi "+(PLATFORM_DEFS.length-7)+" platforms ke waqt bhi dikhao"}</button>`:"");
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
  if(!name||!content)return toast("Naam aur text dono likho");
  if(hasBadChars(name)||hasBadChars(content))return toast("Naam ya text mein chhupay control harf hain, saada text paste karo"); /* Cycle 36 (878) */
  if(charCount(name)>120||charCount(content)>5000) /* Cycle 18 (490) */return toast("Naam 120 aur text 5,000 characters ke andar rakho"); /* Cycle 14 (384) */
  if(customItems.some(x=>x.kind===kind&&normSearch(x.name)===normSearch(name))) /* Cycle 27 (705) */
    return toast("Is naam ka set pehle se hai, doosra naam rakho");
  if(customItems.length>=5000)return toast("Sets 5,000 ki had par hain, pehle kuch puranay hatao"); /* Cycle 34 (853) */
  customItems.push({kind:kind,name:name,content:content});
  if(!store.set("sm-custom",customItems)){customItems.pop();return;}
  document.getElementById("custom-name").value="";document.getElementById("custom-content").value="";
  renderCustomItems();renderLibrary();toast("Apna set save ho gaya");}
async function editCustomItem(i){
  const x=customItems[i];if(!x)return;
  const name=await askPrompt("Set ka naam",x.name);if(name===null)return;
  const content=await askPrompt("Set ka text",x.content);if(content===null)return;
  if(!name.trim()||!hasVisible(content))return toast("Naam aur text dono likho"); /* Cycle 32 (799) */
  if(hasBadChars(name)||hasBadChars(content))return toast("Naam ya text mein chhupay control harf hain, saada text paste karo"); /* Cycle 36 (878) */
  if(charCount(name.trim())>120||charCount(preserveText(content))>5000) /* Cycle 18 (490) */return toast("Naam 120 aur text 5,000 characters ke andar rakho");
  if(customItems.some((y,j)=>j!==i&&y.kind===x.kind&&normSearch(y.name)===normSearch(name.trim()))) /* Cycle 27 (705) */
    return toast("Is naam ka set pehle se hai, doosra naam rakho");
  const before={name:x.name,content:x.content};
  x.name=name.trim();x.content=preserveText(content); /* Cycle 32 (799) */
  if(!store.set("sm-custom",customItems)){Object.assign(x,before);return;}
  renderCustomItems();renderLibrary();toast("Set update ho gaya");
}
async function editBuiltinItem(kind,idx){
  const src=kind==="hashtag"?TAGSETS:PROMPTS;
  const item=src[idx];if(!item)return;
  let mine=customItems.findIndex(x=>x.kind===kind&&x.name===(item[0]+" (mera)"));
  if(mine<0){
    if(customItems.length>=5000)return toast("Sets 5,000 ki had par hain, pehle kuch puranay hatao"); /* Cycle 34 (853) */
    customItems.push({kind:kind,name:item[0]+" (mera)",content:item[1]});
    if(!store.set("sm-custom",customItems)){customItems.pop();return;}
    mine=customItems.length-1;
    toast("Tayyar wala set tumhara apna ban gaya hai, ab edit karo. Asal wala waisa hi rahega");
  }
  renderCustomItems();renderLibrary();
  await editCustomItem(mine);
}
function delCustomItem(i){const removed=customItems[i];if(!removed)return;
  customItems.splice(i,1);
  if(!store.set("sm-custom",customItems)){customItems.splice(i,0,removed);return;}
  renderCustomItems();renderLibrary();
  toast("Set delete ho gaya",()=>{customItems.splice(Math.min(i,customItems.length),0,removed);
    if(store.set("sm-custom",customItems)){renderCustomItems();renderLibrary();}});}
function renderCustomItems(){
  const tagBox=document.getElementById("tags"),promptBox=document.getElementById("prompts");
  if(!tagBox||!promptBox)return;
  const baseTags=TAGSETS.map(([n,t],i)=>`<div class="item clickrow flexrow"><button type="button" class="plain grow-left" data-act="copyText" data-ev="click" data-args='["$datasetT","Hashtags copy ho gaye"]' data-t="${esc(t)}"><span class="title">${esc(n)}</span><span class="desc dblock">${esc(t)}</span></button><button type="button" class="plain" data-act="editBuiltinItem" data-ev="click" data-args='["hashtag",${i}]'>Edit</button></div>`).join("");
  const basePrompts=PROMPTS.map(([n,t],i)=>`<div class="item clickrow flexrow"><button type="button" class="plain grow-left" data-act="copyText" data-ev="click" data-args='["$datasetT","Prompt copy ho gaya"]' data-t="${esc(t)}"><span class="title">${esc(n)}</span><span class="desc dblock">${esc(t)}</span></button><button type="button" class="plain" data-act="editBuiltinItem" data-ev="click" data-args='["prompt",${i}]'>Edit</button></div>`).join("");
  const mine=kind=>customItems.map((x,i)=>({x:x,i:i})).filter(({x})=>x.kind===kind).slice(0,200).map(({x,i})=> /* Cycle 34 (853) */
    `<div class="item clickrow flexrow"><button type="button" class="plain grow-left" data-act="copyText" data-ev="click" data-args='["$datasetT","Copy ho gaya"]' data-t="${esc(x.content)}"><span class="title">${esc(x.name)} (mera)</span><span class="desc dblock">${esc(x.content)}</span></button><button type="button" class="plain" data-act="editCustomItem" data-ev="click" data-args='[${i}]'>Edit</button><button type="button" class="plain" data-act="delCustomItem" data-ev="click" data-args='[${i}]'>Delete</button></div>`).join("");
  tagBox.innerHTML=mine("hashtag")+baseTags;
  promptBox.innerHTML=mine("prompt")+mine("template")+mine("note")+mine("media")+basePrompts; /* Cycle 13 (365) + Cycle 39 (953) */
  const sug=document.getElementById("tag-suggest");
  if(sug)sug.innerHTML=[...customItems.filter(x=>x.kind==="hashtag").slice(0,200) /* Cycle 34 (853) */.map(x=>[x.name+" (mera)",x.content]),...TAGSETS]
    .map(([n,t])=>`<button type="button" class="chipbtn" data-act="addTagSet" data-ev="click" data-args='["$this"]' data-t="${esc(t)}">${esc(n)}</button>`).join("");
}
function addMediaLink(){
  const name=document.getElementById("media-name").value.trim();
  const url=safeUrl(document.getElementById("media-url").value.trim());
  if(!name||!url)return toast("Naam aur sahi https link dono likho");
  if(hasBadChars(name))return toast("Naam mein chhupay control harf hain, saada text likho"); /* Cycle 36 (878) */
  if(charCount(name)>113||charCount(url)>500) /* Cycle 18 (490) */return toast("Naam 113 aur link 500 characters ke andar rakho"); /* Cycle 14 (384) */
  const normMedia=u=>{try{const x=new URL(safeUrl(u));return x.protocol+"//"+x.host+x.pathname.replace(/\/$/,"")+x.search+x.hash;}catch(e){return safeUrl(u);}}; /* Cycle 37 (909): bio jaisa duplicate hisaab, path ke harf asal hain */
  if(mediaLinks.some(x=>normMedia(x.url)===normMedia(url)))return toast("Ye link pehle se save hai");
  if(mediaLinks.some(x=>normSearch(x.name)===normSearch(name))) /* Cycle 27 (705) */return toast("Is naam ka media link pehle se hai, doosra naam rakho");
  if(mediaLinks.length>=5000)return toast("Media links 5,000 ki had par hain, pehle kuch puranay hatao"); /* Cycle 34 (853) */
  mediaLinks.push({name:name,url:url});
  if(!store.set("sm-media",mediaLinks)){mediaLinks.pop();return;}
  document.getElementById("media-name").value="";document.getElementById("media-url").value="";
  renderMediaLinks();toast("Media link save ho gaya");}
function delMediaLink(i){const removed=mediaLinks[i];if(!removed)return;
  mediaLinks.splice(i,1);
  if(!store.set("sm-media",mediaLinks)){mediaLinks.splice(i,0,removed);return;}
  renderMediaLinks();toast("Media link delete ho gaya");}
function renderMediaLinks(){
  const el=document.getElementById("media-list");if(!el)return;
  const normMedia2=u=>{try{const x=new URL(safeUrl(u));return x.protocol+"//"+x.host+x.pathname.replace(/\/$/,"")+x.search+x.hash;}catch(e){return safeUrl(u);}}; /* Cycle 37 (909) */
  const fromPosts=[...new Map(posts.map(p=>safeUrl(p.media)).filter(Boolean).map(u=>[normMedia2(u),u])).values()]
    .filter(u=>!mediaLinks.some(x=>normMedia2(x.url)===normMedia2(u))).map(u=>({name:"Post mein istemal hua",url:u,post:true}));
  const rows=[...mediaLinks.map((x,i)=>({...x,i:i})),...fromPosts];
  /* Cycle 34 (853): pehle 200 media link, kul ginati neeche hai */
  el.innerHTML=(rows.length?rows.slice(0,200).map(x=>`<div class="item"><div class="main"><div class="title">${esc(x.name)}</div>
    <div class="desc"><a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.url)}</a></div></div>
    <div class="acts"><button type="button" class="plain" data-act="useMediaInComposer" data-ev="click" data-args='["${escArg(x.url)}"]'>Composer mein lagao</button><button type="button" class="plain" data-act="copyText" data-ev="click" data-args='["${escArg(x.url)}","Media link copy ho gaya"]'>Copy</button>
    ${x.post?"":`<button type="button" class="plain" data-act="delMediaLink" data-ev="click" data-args='[${x.i}]'>Delete</button>`}</div></div>`).join("")
    :'<div class="empty"><b>Abhi koi media link save nahi.</b> Upar se pehla link add karo.</div>')
    +(rows.length>200?'<div class="empty">Pehle 200 media links dikh rahe hain, kul '+rows.length+' hain.</div>':"");
}
async function useMediaInComposer(url){
  const el=document.getElementById("p-media");
  if(el.value.trim()&&el.value.trim()!==url
    &&!(await askConfirm("Composer mein pehle se media laga hai. Usay is link se badal dein?")))return;
  el.value=url;
  openSection("composer");renderPreview();saveComposerDraft();
  toast("Media link composer mein lag gaya");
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
    toast(plural(posts.length,"post","posts")+" CSV mein chali gayin"
      +(teamN?". "+plural(teamN,"team post","team posts")+" wapis import par personal banegi":"")
      +(photoN?". "+plural(photoN,"phone wali photo","phone wali photos")+" CSV mein nahi gayi, backup export mein jayegi":""));
  }else{
    /* Cycle 29 (744): status ki tareekhein bhi jatay hain */
    const rows=[["brand","from_account","date","status","website_issue","note","reply","next_action","status_date","status_dates"],
      ...outreach.map(o=>[o.brand,o.from,o.date,o.status,o.website_issue||"",o.note||"",o.reply||"",o.next_action||"",o.statusDate||"",JSON.stringify(o.statusDates||{})])];
    downloadText("omnisocial-brands-"+karachiDate()+".csv",rows.map(r=>r.map(csvCell).join(",")).join("\n")+"\n"); /* Cycle 24 (646) */
    toast(plural(outreach.length,"brand","brands")+" CSV mein chalay gaye");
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
  if(file.size>10485760)return toast("File bohat bari hai, 10 MB se chhoti do");
  file.text().then(t=>{
    const rows=parseCSV(t);
    if(!rows)return toast("CSV mein quote ki shakl kharab hai, file theek karke dobara import karo, kuch import nahi hua"); /* Cycle 38 (930) */ /* Cycle 37 (911) */
    if(rows.length<2)return toast("CSV mein header ke baad koi line nahi mili");
    const headAliases38={caption:"text",post_text:"text",content:"text",message:"text",platform_name:"platform",channel:"platform",network:"platform",account_handle:"account",account_name:"account",handle:"account",username:"account",first_comment:"comment",media_link:"media",media_url:"media",image_url:"media",video_url:"media",image:"media",photo_url:"media",posttype:"post_type",type:"post_type",time_zone:"timezone",tz:"timezone",from:"from_account",sender_account:"from_account",website:"website_issue",issue:"website_issue",next:"next_action",reach:"result_reach",saves:"result_saves",clicks:"result_clicks",scheduled_date:"date",schedule_date:"date",publish_date:"date",post_date:"date",scheduled_time:"time",publish_time:"time",brand_name:"brand",company:"brand",dm_date:"date",sent_date:"date",caption_text:"text",post_caption:"text",social_platform:"platform",social_network:"platform",account_username:"account",profile_handle:"account",brand_handle:"brand",scheduled_at:"date",publish_at:"date"}; /* Cycle 40 (970) */ /* Cycle 39 (952): doosray tools walay header bhi chaltay hain */
    const head=rows[0].map(h=>{const k=String(h).trim().toLowerCase().replace(/[\s-]+/g,"_");return headAliases38[k]||k;}); /* Cycle 38 (928): Post Type / First comment walay header bhi chaltay hain */
    /* Cycle 25 (664): duplicate header par pehla column chup chaap
       jeet jata tha, doosra data ghayab ho jata tha */
    const dupHead=head.filter((h,i)=>h&&head.indexOf(h)!==i);
    if(dupHead.length)return toast("CSV mein duplicate header hai: "+dupHead[0]+". Aik header aik dafa rakho, phir import karo");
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
          workspace_id:null,workspace_name:"",server_id:null,history:[{at:karachiDate(),what:"CSV se ayi"}],variants:csvVariants}; /* Cycle 15 (411) */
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
    toast(added+" add hue"+(skipped?", "+skipped+" ghalat ya duplicate line skip huin":""));
  }).catch(()=>toast("CSV parhi nahi gayi, file check karo"));
}
async function enableNotifications(btn){
  const state=document.getElementById("notify-state");
  if(!("Notification" in window)){if(state)state.textContent="Ye browser khabar nahi deta.";return;}
  const perm=await Notification.requestPermission();
  if(state)state.textContent=perm==="granted"?"Khabar on hai. Follow-up due hoga to yahin se pata chalega.":"Ijazat nahi mili, khabar band rahegi.";
  if(perm==="granted")checkNotifications(true);
}
function checkNotifications(force){
  if(!("Notification" in window)||Notification.permission!=="granted")return;
  const due=dueCount();
  const expiring=connections.filter(c=>c.expiry_state==="expiring_soon"||c.status==="reconnect_needed").length;
  let last="";try{last=localStorage.getItem("sm-notify-day")||""}catch(e){}
  if(!force&&last===karachiDate())return; /* Cycle 24 (646) */
  if(due||expiring){
    new Notification("OmniSocial",{body:(due?due+" follow-up due hain. ":"")+(expiring?expiring+" accounts dobara connect mangtay hain.":"")});
    try{localStorage.setItem("sm-notify-day",karachiDate())}catch(e){} /* Cycle 24 (646) */
  }
}
function renderLibrary(){
  const q=searchFold(((document.getElementById("lib-search")||{}).value||"").trim()); /* Cycle 26 (682) */
  let shown=0;
  document.querySelectorAll("#tags .clickrow, #prompts .clickrow").forEach(el=>{
    const hit=!q||searchFold(el.textContent) /* Cycle 32 (811) */.includes(q) /* Cycle 26 (682) */;
    el.style.display=hit?"":"none";if(hit)shown++;
  });
  document.querySelectorAll("#bio-list .item, #media-list .item").forEach(el=>{ /* Cycle 15 (420) */
    const hit=!q||searchFold(el.textContent) /* Cycle 32 (811) */.includes(q) /* Cycle 26 (682) */;
    el.style.display=hit?"":"none";if(hit)shown++;
  });
  setCount("lib-count",q?plural(shown,"cheez mili","cheezain mili"):"");
}
async function useTemplate(el){
  const t=document.getElementById("p-text");
  if(t.value.trim()&&t.value.trim()!==el.dataset.t.trim()&&
     !(await askConfirm("Caption pehle se likha hai. Template lagane se wo badal jayega. Laga dein?")))return;
  t.value=el.dataset.t;t.dispatchEvent(new Event("input"));updateCount();renderPreview();t.focus();
  toast("Template upar aa gaya, apne alfaaz mein badal lena");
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
    ?"Draft khud save ho gaya, "+new Date().toLocaleTimeString("en",{hour:"numeric",minute:"2-digit"})
      +(curDraft.mediaDropped?". Phone wali photo/video draft mein save nahi hoti, reload ke baad dobara lagani hogi":"") /* Cycle 24 (641) */
    :"";
}
["p-text","p-media","p-comment","p-date","p-time","p-variant-x","p-variant-li"]
  .forEach(id=>document.getElementById(id).addEventListener("input",saveComposerDraft));
["p-platform","p-account","p-status","p-type","p-tz","p-workspace","p-assignee","p-recycle"]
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
(function fillAnalyticsPlatforms(){const opts=PLATFORM_DEFS.map(d=>`<option>${esc(d.name)}</option>`).join("");const a=document.getElementById("a-platform");if(a)a.innerHTML=opts;const f=document.getElementById("a-filter");if(f)f.innerHTML='<option value="">Sab platforms</option>'+opts;})();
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
{const empForm=document.getElementById("emp-form");if(empForm)empForm.addEventListener("submit",e=>{e.preventDefault();addEmployee();});}
onEnter("team-accept-ws",()=>acceptInvite());
onEnter("team-accept-token",()=>acceptInvite());
onEnter("custom-name",addCustomItem);onEnter("custom-content",addCustomItem);
onEnter("media-name",addMediaLink);onEnter("media-url",addMediaLink);
onEnter("slot-times",()=>document.getElementById("slot-save").click());
const themeBtn=document.getElementById("theme-toggle");
function paintTheme(){const light=document.documentElement.dataset.theme==="light";
  themeBtn.textContent=light?"Dark theme karo":"Light theme karo";themeBtn.setAttribute("aria-pressed",String(light));
  const meta=document.querySelector('meta[name="theme-color"]');
  if(meta)meta.setAttribute("content",light?"#f7f7f5":"#141415");
  // Issue 6: favicon aur manifest bhi theme ke saath badaltay hain
  const fav=document.getElementById("favicon");
  if(fav)fav.href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' rx='22' fill='"+(light?"%23f7f7f5":"%2319191b")+"'/><circle cx='50' cy='50' r='14' fill='%238b5cf6'/></svg>";
  const man=document.getElementById("manifest-link");
  if(man)man.href=light?"manifest-light.webmanifest":"manifest.webmanifest";}
themeBtn.addEventListener("click",()=>{const next=document.documentElement.dataset.theme==="light"?"dark":"light";
  document.documentElement.dataset.theme=next;try{localStorage.setItem("sm-theme",next)}catch(e){}paintTheme();});
paintTheme();
if("serviceWorker" in navigator&&location.protocol.startsWith("http")){
  navigator.serviceWorker.register("sw.js").then(reg=>{
    reg.addEventListener("updatefound",()=>{const nw=reg.installing;if(!nw)return;
      nw.addEventListener("statechange",()=>{
        if(nw.state==="installed"&&navigator.serviceWorker.controller)
          toast("Nayi version aa gayi hai, page refresh kar lo",()=>location.reload());});});
  }).catch(()=>{});
}

// ---- Backend mode (optional): URL + login ho to API se sync, warna localStorage ----
let backend=store.get("sm-backend",{url:"",token:"",email:""});
if(!backend||typeof backend!=="object"||Array.isArray(backend))backend={url:"",token:"",email:""};
backend={url:typeof backend.url==="string"?backend.url:"",token:typeof backend.token==="string"?backend.token:"",
  email:typeof backend.email==="string"?backend.email.trim().toLowerCase():""}; /* Cycle 21 (568) */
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
    const prevEmail=owner.split("|").slice(1).join("|")||"pehle user";
    txt.textContent="Khayal rahe: is browser mein "+prevEmail+" ka local data hai ("
      +total+" cheezain). Ye data "+(backend.email||"naye user")
      +" ke server par chup chaap nahi jayega, push roka hua hai. Server wala data lao to purana badal jayega, ya purana local data saaf karke shuru karo, ya agar ye data tumhara hi hai to neeche se bata do.";
    if(clearBtn)clearBtn.hidden=false;
    if(mineBtn)mineBtn.hidden=false;
  }else if(total>0&&!owner){
    txt.textContent="Login ho gaya hai, lekin is browser ka data purana ho sakta hai aur ye bhi pakka nahi ke ye isi account ka hai ("
      +total+" cheezain). Bhejne se pehle server wala data la kar check kar lo. Push karne par pehle poochha jayega.";
    if(clearBtn)clearBtn.hidden=false;
    if(mineBtn)mineBtn.hidden=false;
  }else{
    txt.textContent="Login ho gaya hai. Is browser ka data purana ho sakta hai, server wala taaza data lanay ke liye yahin se pull kar lo.";
    if(clearBtn)clearBtn.hidden=true;
    if(mineBtn)mineBtn.hidden=true;
  }
}
async function clearLocalForNewUser(){
  const total=localDataTotal();
  if(!(await askConfirm("Is browser ka purana local data saaf kar dein ("+total+" cheezain: posts, brands, number, links, inbox)? Backend login rahega. Pehle Export kar lena behtar hai. Saaf ke baad page dobara khulega.")))return;
  const keep=new Set(["sm-backend","sm-backend-host","sm-theme","sm-tz"]);
  Object.keys(localStorage).filter(k=>k.startsWith("sm-")&&!keep.has(k))
    .forEach(k=>localStorage.removeItem(k));
  setLocalOwner();
  toast("Purana local data saaf ho gaya, page dobara khul raha hai");
  setTimeout(()=>location.reload(),700);
}
async function claimLocalData(){
  if(!(await askConfirm("Pakka ye local data isi account ("+(backend.email||"")+") ka hai? Phir push bina rok ke chalega.")))return;
  setLocalOwner();paintSyncBanner();
  toast("Theek hai, ye data isi account ka mana jayega");
}
function setSync(state,msg){
  const dot=document.getElementById("sync-dot"),txt=document.getElementById("sync-text");
  if(dot)dot.className="syncdot"+(state==="on"?" on":state==="busy"?" busy":state==="err"?" err":"");
  if(txt)txt.textContent=msg;
}
function syncIdle(){
  if(backend.token&&backend.url)setSync("on","Backend login hai, "+(backend.email||"")+" — data purana ho sakta hai, Library se pull karo");
  else setSync("","Local mode, data is browser mein hai");
}
function syncDone(what){
  const t=new Date().toLocaleTimeString("en",{hour:"numeric",minute:"2-digit"});
  setSync("on",what+" "+t+" par");
}
function beSave(){store.set("sm-backend",backend);}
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
    backend.token="";connections=[];myRole="";workspaceId=null;teamMembers=[];workspaces=[];auditLog=[];
    try{localStorage.removeItem("sm-sync-hashes");localStorage.removeItem("sm-backend-host");}catch(e){}
  }
  backend.url=next;
}
async function beFetch(path,opts){
  const url=(backend.url||"").trim().replace(/\/$/,"");
  if(!url)throw new Error("Pehle backend ka address likho");
  let parsed;try{parsed=new URL(url)}catch(e){throw new Error("Backend address sahi nahi, https:// se shuru karo")}
  if(parsed.protocol==="http:"&&parsed.hostname==="[::1]")throw new Error("Backend address mein [::1] ki jagah 127.0.0.1 likho, browser [::1] wala address rok deta hai"); /* Scan fix */
  if((parsed.protocol!=="https:"&&!["localhost","127.0.0.1","[::1]"].includes(parsed.hostname)) /* Cycle 31 (785) */||parsed.username||parsed.password||parsed.search||parsed.hash)throw new Error("Backend address https hona chahiye, baghair password/query ke, warna browser rok dega"); /* Cycle 12 (330) */
  setSync("busy","Backend se baat ho rahi hai…");
  const ctrl=new AbortController();const timer=setTimeout(()=>ctrl.abort(),30000);
  // Cycle 9 (251): login/register/reset/verify par purana token nahi
  // jata. Backend address badal kar login karo to puranay server ka
  // token naye server ko leak ho jata tha.
  const noAuth=["/api/auth/login","/api/auth/register","/api/auth/forgot-password",
    "/api/auth/reset-password","/api/auth/verify-email"].includes(path);
  const extraHeaders=(opts&&opts.headers)||{};
  let res;try{res=await fetch(url+path,Object.assign({},opts||{},{signal:ctrl.signal,headers:{"Content-Type":"application/json",...(backend.token&&!noAuth?{Authorization:"Bearer "+backend.token}:{}),...extraHeaders}}));}
  catch(e){setSync("err","Backend tak nahi pahuncha, local data mehfooz hai");
    throw new Error(e.name==="AbortError"?"Server ne 30 second mein jawab nahi diya, dobara try karo":"Server tak nahi pahuncha, address aur internet check karo")}
  finally{clearTimeout(timer)}
  const data=await res.json().catch(()=>({}));
  if(!res.ok){
    if(res.status===401&&backend.token&&!path.startsWith("/api/auth/")){
      backend.token="";beSave();connections=[];myRole="";workspaceId=null;teamMembers=[];workspaces=[];auditLog=[];
      try{localStorage.setItem("sm-sync-hashes",JSON.stringify({scope:backend.url+"|"+(backend.email||""),map:{},version:null /* Cycle 11 (298): yahan d tha hi nahi, puranay hash saaf nahi hotay thay */}))}catch(e){}
      setSync("err","Backend login expire ho gaya, Library mein dobara login karo");
      beStatus("Login expire ho gaya hai. Library mein dobara login karo, local data mehfooz hai.");
      renderConnect();renderTeam();renderComposerWorkspace();
      throw new Error("Login expire ho gaya hai, Library mein dobara login karo");
    }
    setSync("err","Backend ne mana kiya, Library mein wajah likhi hai");throw new Error(data.error||("Server jawab: "+res.status));
  }
  return data;
}
/* Cycle 21 (557): reset/verify token aur forgot email bhi usi
   server ko jati hai jis ki tasdeeq login par hoti hai */
async function confirmBackendHost(what){
  let host="";try{host=new URL(backend.url).host}catch(e){toast("Backend address sahi nahi, https:// se shuru karo");return false;}
  let confirmed="";try{confirmed=localStorage.getItem("sm-backend-host")||""}catch(e){}
  if(confirmed===host)return true;
  if(!(await askConfirm(what+" is server ko jayega:\n"+host+"\n\nYe wohi server hai jo tum ne khud lagaya hai? Agar ye address kisi aur ne diya hai to Cancel karo.")))return false;
  try{localStorage.setItem("sm-backend-host",host)}catch(e){}
  return true;
}
async function backendAuth(mode,btn){return withBusy(btn,()=>backendAuthInner(mode));}
async function backendAuthInner(mode){
  setBackendUrlFromInput();
  backend.email=document.getElementById("be-email").value.trim().toLowerCase(); /* Cycle 21 (568) */
  const pass=document.getElementById("be-pass").value;
  if(!backend.url||!backend.email||!pass)return toast("Address, email aur password, teeno likho");
  if(!(await confirmBackendHost("Tumhara email aur password")))return; /* Cycle 21 (557) */
  try{
    const data=await beFetch("/api/auth/"+mode,{method:"POST",body:JSON.stringify({email:backend.email,password:pass})});
    backend.token=data.token;const beSaved=store.set("sm-backend",backend);document.getElementById("be-pass").value="";syncDone("Backend login ho gaya,");
    if(!beSaved)toast("Login ho gaya lekin browser mein save nahi hua, refresh par dobara login karna parega");
    beStatus("Login ho gaya: "+backend.email+" ("+backend.url+"). Is browser ka data purana ho sakta hai, server wala lanay ke liye neeche 'Server se data lao' dabao.");
    {const scope=backend.url+"|"+backend.email,owner=localOwnerScope();
     if(localDataTotal()===0||owner===scope)setLocalOwner();}
    paintSyncBanner();
    connections=[];myRole="";workspaceId=null;teamMembers=[];workspaces=[];auditLog=[];connected={};store.set("sm-connected",connected); /* Cycle 14 (387): puranay account ke nishaan naye par nahi */
    try{localStorage.setItem("sm-sync-hashes",JSON.stringify({scope:backend.url+"|"+(backend.email||""),map:{},version:null}))}catch(e){}
    loadConnections();loadTeam();
    toast(mode==="register"?"Account ban gaya, login ho gaya":"Login ho gaya");
  }catch(e){beStatus("Nahi hua: "+e.message);toast(e.message);}
}
async function backendLogout(){
  // Issue 74: server par bhi token band, saaray devices se logout
  if(backend.token&&backend.url){try{await beFetch("/api/auth/logout",{method:"POST",body:"{}"});}catch(e){}}
  backend.token="";beSave();connected={};store.set("sm-connected",connected); /* Cycle 14 (387) */
  try{localStorage.removeItem("sm-sync-hashes")}catch(e){}
  connections=[];myRole="";workspaceId=null;teamMembers=[];workspaces=[];auditLog=[];
  syncIdle();renderConnect();renderTeam();paintSyncBanner(true);
  beStatus("Backend logout ho gaya, local data waisa hi hai");toast("Backend logout ho gaya");}
async function changePassword(btn){
  if(!backend.token)return toast("Pehle backend login karo");
  const cur=await askPrompt("Maujooda password likho","","password");if(cur===null)return;
  const next=await askPrompt("Naya password likho, kam az kam 8 characters","","password");if(next===null)return;
  if(charCount(next)<8||charCount(next)>128||!next.trim())return toast("Naya password 8 se 128 characters ho, sirf spaces na hon"); /* Cycle 22 (585) + Cycle 25 (665) */
  return withBusy(btn,async()=>{
    try{const d=await beFetch("/api/auth/change-password",{method:"POST",
      body:JSON.stringify({current_password:cur,new_password:next})});
      backend.token=d.token;beSave();beStatus("Password badal gaya, baqi devices se logout ho gaya");
      toast("Password badal gaya");}
    catch(e){beStatus("Nahi hua: "+e.message);toast(e.message);}
  });
}
async function forgotPassword(btn){
  setBackendUrlFromInput();
  backend.email=document.getElementById("be-email").value.trim().toLowerCase(); /* Cycle 21 (568) */
  if(!backend.url||!backend.email)return toast("Backend address aur email likho, phir reset token ayega");
  if(!(await confirmBackendHost("Tumhari email")))return; /* Cycle 21 (557) */
  return withBusy(btn,async()=>{
    try{
      const d=await beFetch("/api/auth/forgot-password",{method:"POST",
        body:JSON.stringify({email:backend.email})});
      beStatus(d.message+" Token email/webhook se ayega, phir 'Reset token se password lagao' dabao.");
      toast("Agar account hai to reset token bhej diya gaya hai");
    }catch(e){beStatus("Nahi hua: "+e.message);toast(e.message);}
  });
}
async function resetWithToken(btn){
  setBackendUrlFromInput();
  if(!backend.url)return toast("Pehle backend address likho");
  const token=await askPrompt("Email se aya reset token likho");
  if(token===null||!token.trim())return;
  const next=await askPrompt("Naya password likho, kam az kam 8 characters","","password");
  if(next===null)return;
  if(charCount(next)<8||charCount(next)>128||!next.trim())return toast("Naya password 8 se 128 characters ho, sirf spaces na hon"); /* Cycle 22 (585) + Cycle 25 (665) */
  if(!(await confirmBackendHost("Reset token aur naya password")))return; /* Cycle 21 (557) */
  return withBusy(btn,async()=>{
    try{
      const d=await beFetch("/api/auth/reset-password",{method:"POST",
        body:JSON.stringify({token:token.trim(),new_password:next})});
      beStatus(d.message);toast("Password badal gaya, ab login karo");
    }catch(e){beStatus("Nahi hua: "+e.message);toast(e.message);}
  });
}
async function verifyEmailFlow(btn){
  setBackendUrlFromInput();
  if(!backend.url)return toast("Pehle backend address likho");
  const token=await askPrompt("Email se aya verify token likho. Token nahi aya to khali chor kar Theek hai dabao, naya bhej dein ge (login lazmi hai)");
  if(token===null)return;
  if(token.trim()&&!(await confirmBackendHost("Verify token")))return; /* Cycle 21 (557) */
  return withBusy(btn,async()=>{
    try{
      if(token.trim()){
        await beFetch("/api/auth/verify-email",{method:"POST",
          body:JSON.stringify({token:token.trim()})});
        beStatus("Email verify ho gayi hai");toast("Email verify ho gayi");
      }else{
        if(!backend.token)return toast("Naya verify token bhejne ke liye pehle login karo");
        const d=await beFetch("/api/auth/resend-verify",{method:"POST",body:"{}"});
        beStatus(d.message||"Verify token bhej diya gaya hai");
        toast(d.email_verified?"Email pehle se verify hai":"Verify token bhej diya gaya hai");
      }
    }catch(e){beStatus("Nahi hua: "+e.message);toast(e.message);}
  });
}
async function backendPush(btn){return withBusy(btn,()=>backendPushInner());}
async function backendPushInner(){
  setBackendUrlFromInput(); // Cycle 11 (319): address badla ho to purana server chup chaap nahi chalta
  if(!backend.token)return toast("Pehle login karo");
  {const scope=(backend.url||"")+"|"+(backend.email||""),owner=localOwnerScope(),total=localDataTotal();
   if(total>0&&owner!==scope){
     const prevEmail=owner?owner.split("|").slice(1).join("|"):"anjaan";
     if(!(await askConfirm("Is browser ka local data ("+total+" cheezain) "
       +(owner?prevEmail+" ka lagta hai, "+(backend.email||"is account")+" ka nahi"
              :"kis account ka hai ye pakka nahi")
       +". Ye data is account ke server par bhejun? Galat account par gaya to wahan ka data badal jayega. Pehle pull karke check karna behtar hai."))){
       paintSyncBanner();return toast("Push rok diya hai, pehle neeche walay banner se faisla kar lo");}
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
    if(tooBig){beStatus("Sync nahi hua: "+tooBig[0]+" mein 5,000 se zyada cheezain hain ("+tooBig[1].length+"). Kuch kam karke dobara bhejo, server wala data waisa hi hai.");
      return toast("Sync nahi hua, "+tooBig[0]+" 5,000 ki had se bara hai");}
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
    syncDone("Server par save ho gaya,");
    beStatus("Server par save ho gaya: "+plural(counts.posts||0,"personal post","personal posts")+", "+plural(counts.outreach||0,"outreach brand","outreach brands")+", "+plural(counts.bio||0,"bio link","bio links")+", "+plural(counts.library||0,"apna set","apnay set")
      +(skipped?". "+skipped+" hisay nahi badlay thay, dobara nahi bheje":"")
      +(teamCount?". "+plural(teamCount,"team post","team posts")+" sync mein nahi gayin, wo pehle se server par approval flow mein hain":"")
      +(personalPosts.some(p=>/^data:/.test(p.media||""))?". Phone se lagi photo server par nahi gayi, wo sirf is browser mein hai":"")
      +". Theme server par nahi jati, backup mein jati hai."); /* Cycle 15 (405) */
    setLocalOwner();paintSyncBanner(true);
    toast("Data server par chala gaya");
  }catch(e){
    /* Cycle 24 (633): aadha sync save ho gaya ho to sach wahi hai,
       poora fail nahi likha jata */
    if(syncDoneChunks.length){
      const msg="Aadha sync save ho gaya hai ("+syncDoneChunks.join(", ")
        +"), "+(syncCurrentChunk||"agla")+" hisay par ruk gaya: "+e.message
        +". Dobara push karo, save hisay dobara nahi jayenge.";
      beStatus(msg);toast(msg);
    }else{beStatus("Nahi hua: "+e.message);toast(e.message);}
  }
}
async function backendPull(btn){return withBusy(btn,()=>backendPullInner());}
async function backendPullInner(){
  setBackendUrlFromInput();
  if(!backend.token)return toast("Pehle login karo");
  try{
    const d=await beFetch("/api/sync");
    if(!d||typeof d!=="object"||Array.isArray(d))throw new Error("Server se data sahi shakal mein nahi aya");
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
    const counts="Server par hai: "+plural(newPersonal.length,"personal post","personal posts")+", "
      +plural(newOutreach.length,"outreach brand","outreach brands")+", "
      +plural(newStats.length,"analytics record","analytics records")+", "
      +plural(newBio.length,"bio link","bio links")+".\n"
      +"Is browser mein hai: "+plural(posts.filter(p=>!p.workspace_id).length,"personal post","personal posts")+", "
      +plural(outreach.length,"outreach brand","outreach brands")+", "
      +plural(stats.length,"analytics record","analytics records")+", "
      +plural(bio.length,"bio link","bio links")+".";
    const emptyWarn=[];
    if(hasPosts&&!newPersonal.length&&posts.some(p=>!p.workspace_id))emptyWarn.push("server par personal posts khali hain, local posts ur jayengi");
    if(hasOutreach&&!newOutreach.length&&outreach.length)emptyWarn.push("server par outreach khali hai, local brands ur jayenge");
    if(hasBio&&!newBio.length&&bio.length)emptyWarn.push("server par bio links khali hain, local links ur jayenge");
    if(hasStats&&!newStats.length&&stats.length)emptyWarn.push("server par analytics khali hai, local record ur jayenge");
    if(Array.isArray(d.library)&&!d.library.length&&(customItems.length||mediaLinks.length))emptyWarn.push("server par apnay set/media links khali hain, local ur jayenge");
    const newInbox=sanitizeInbox(d.inbox);
    if(Array.isArray(d.inbox)&&!newInbox.length&&inbox.length)emptyWarn.push("server par inbox khali hai, local messages ur jayenge");
    if(!(await askConfirm(counts+"\nServer wala data is browser ke personal data ki jagah le lega."
      +(teamPosts.length?" Team posts mehfooz rahengi.":"")
      +(emptyWarn.length?"\nKhayal rahe: "+emptyWarn.join("; ")+".":"")
      +"\nTheek hai?")))return;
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
      beStatus("Server ka data aya lekin is browser mein save nahi hua, purana data wapis lag gaya");
      setSync("err","Save nahi hua, purana local data mehfooz hai");return;}
    // Cycle 12 (329): sync version tab yaad hota hai jab data asal
    // mein save ho jaye. Pehle save fail honay par bhi naya version
    // lag jata tha aur agla push puranay local data se server ka
    // naya data ura deta tha, 409 bhi nahi ata tha.
    try{localStorage.setItem("sm-sync-hashes",JSON.stringify({scope:backend.url+"|"+(backend.email||""),map:{},version:Number.isInteger(d.sync_version)?d.sync_version:null}))}catch(e){}
    resetEditUI();resetComposerSettings();document.getElementById("p-text").value="";
    clearComposerDraftStorage();paintDraftState();
    renderAll();renderAccountSelect();
    syncDone("Server se data aa gaya,");
    beStatus("Server se data aa gaya: "+plural(newPersonal.length,"personal post","personal posts")+", "+plural(newOutreach.length,"outreach brand","outreach brands")
      +(teamPosts.length?". "+plural(teamPosts.length,"team post","team posts")+" mehfooz rahin":"")
      +(skippedNotes?". "+plural(skippedNotes,"note","notes")+" kisi account se match nahi hue, ghalat account par lagane ke bajaye chor diye":""));
    setLocalOwner();paintSyncBanner(true);
    toast("Server wala data lag gaya");
  }catch(e){beStatus("Nahi hua: "+e.message);toast(e.message);}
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
  if(backend.token){beStatus("Backend login save hai: "+(backend.email||"")+" ("+backend.url+"). Is browser ka data purana ho sakta hai, server wala lanay ke liye neeche 'Server se data lao' dabao.");
    paintSyncBanner();loadConnections();loadTeam();}
  syncIdle();
  let healthBusy=false;
  setInterval(()=>{if(backend.token&&backend.url&&!document.hidden&&!healthBusy){
    healthBusy=true;
    fetch(backend.url.trim().replace(/\/+$/,"")+"/health",{signal:AbortSignal.timeout(10000)}).then(r=>{
      if(r.ok){const t=document.getElementById("sync-text");
        if(t&&/jawab nahi|nahi pahuncha/.test(t.textContent))syncIdle();}
      else setSync("err","Backend jawab nahi de raha");})
    .catch(()=>setSync("err","Backend tak nahi pahuncha, local data mehfooz hai"))
    .finally(()=>{healthBusy=false;});
  }},120000);
})();
function renderAll(){
  // Cycle 6 (124): saaray section har dafa nahi bante, sirf khula wala
  renderBackupNote();renderNavCounts();updateCount();renderPreview();updateBulkCount();renderEmployees();
  const active=document.querySelector(".section.active");
  const name=active?active.id.replace("s-",""):"dashboard";
  ({dashboard:renderDash,queue:renderPosts,calendar:renderCal,outreach:renderOutreach,
    accounts:renderAccounts,connect:renderConnect,team:renderTeam,whatsapp:renderWhatsApp,analytics:renderStats,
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
document.getElementById("shortcuts-btn").addEventListener("click",()=>shortcutsDlg.showModal());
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
function clearQueueFilters(render=true){queueDate="";document.getElementById("q-search").value="";recycleOnly=false;const qa=document.getElementById("q-assignee");if(qa)qa.value="";const rb=document.getElementById("q-recycle-btn");if(rb)rb.setAttribute("aria-pressed","false");const qw=document.getElementById("q-workspace");if(qw)qw.value="";
  document.getElementById("q-filter").value="";document.getElementById("q-platform").value="";if(render)renderPosts();}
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
  if(!done)return toast(teamSkipped?"Team posts ka status bulk se nahi badalta, approval flow se karo":"In posts ki date nahi lagi, pehle date do phir ready karo");
  posts.push(...recycleCopies);
  if(!store.set("sm-posts",posts)){posts=snap;return;}
  selectedPosts.clear();renderPosts();renderDash();
  toast(plural(done,"post","posts")+" "+STATUS_LABEL[status]+" ho gayin"
    +(skipped?". "+plural(skipped,"post","posts")+" reh gayin ("+[skipWhy.date?skipWhy.date+" date nahi":"",skipWhy.limit?skipWhy.limit+" limit se lambi":"",skipWhy.future?skipWhy.future+" mustaqbil ki":"",skipWhy.comment?skipWhy.comment+" pehla comment lamba":""].filter(Boolean).join(", ")+")":"") /* Cycle 17 (472) */
    +(pastReady?". "+plural(pastReady,"post","posts")+" ka waqt guzar chuka tha, wo foran due hain":"") /* Cycle 25 (660) */
    +(recycleFull?". Queue 5,000 ki had par hai, "+plural(recycleFull,"dobara wali copy","dobara wali copies")+" nahi bani":"") /* Cycle 37 (910) */
    +(teamSkipped?". "+plural(teamSkipped,"team post","team posts")+" nahi badli, un ka status approval se badalta hai":""));}
function bulkCopy(){
  const sel=posts.filter(p=>selectedPosts.has(p.id));
  if(!sel.length)return;
  copyText(sel.map(p=>"--- "+p.platform+(p.date?" "+p.date:"")+" ---\n"+effectiveVariant(p)+ /* Cycle 19 (501) */(p.comment?"\nPehla comment: "+sliceChars(p.comment,Math.min(5000,LIMITS[p.platform]||5000)):"")).join("\n\n"), /* Cycle 15 (410) + Cycle 28 (723) */
    plural(sel.length,"post","posts")+" copy ho gayin");}
async function bulkDelete(){
  const ids=new Set([...selectedPosts].filter(id=>posts.some(p=>p.id===id)));
  if(!ids.size)return;
  // Cycle 9 (260): team post sirf yahan se delete hoti thi, server par
  // reh jati thi aur wapis aa jati thi. Bulk mein team post nahi urti.
  const teamIds=new Set([...ids].filter(id=>{const p=posts.find(x=>x.id===id);return p&&p.workspace_id;}));
  const personalIds=new Set([...ids].filter(id=>!teamIds.has(id)));
  if(!personalIds.size)return toast("Team posts bulk se delete nahi hotin, aik aik karke approval flow se karo");
  const hiddenCount=[...personalIds].filter(id=>!lastVisiblePostIds.has(id)).length;
  if(!(await askConfirm(plural(personalIds.size,"post","posts")+" delete kar dein?"
    +(hiddenCount?" Un mein se "+hiddenCount+" is filter mein nahi dikh rahe, wo bhi delete honge.":"")
    +(teamIds.size?" "+plural(teamIds.size,"team post","team posts")+" nahi uregi, wo server par hai.":"")
    +" Delete ke baad kuch dair Undo milega.")))return;
  const snap=JSON.parse(JSON.stringify(posts));
  const removedPosts=posts.filter(p=>personalIds.has(p.id));
  posts=posts.filter(p=>!personalIds.has(p.id));
  if(!store.set("sm-posts",posts)){posts=snap;return;}
  selectedPosts.clear();renderPosts();renderDash();
  // Cycle 12 (337): Undo sirf uri hui posts wapis lata hai, beech
  // mein bani nayi posts nahi urtin
  toast(plural(personalIds.size,"post delete ho gayi","posts delete ho gayin")
    +(teamIds.size?". "+plural(teamIds.size,"team post","team posts")+" nahi uri, wo server par hain":""),()=>{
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
  '<p class="sr-only" role="status">Load ho raha hai</p>';}
function errorRow(title,msg,retry){
  return '<div class="errbox"><b>'+esc(title)+'</b> '+esc(msg)+
  '<div class="emptyact"><button type="button" class="ghost" data-act="'+esc(retry)+'" data-ev="click">Dobara try karo</button></div></div>';}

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
    {done:realConnected||localMark,title:"Aik account connect karo",sub:localMark?"Local nishaan lag gaya hai, ye qadam yahan pura hai. Sach ye hai ke ye sirf is browser ka nishaan hai, asal confirm backend login ke baad provider se hoga.":"Aik baar approve karo, phir bar bar login nahi mangay ga. Baghair connect bhi tool chalta hai, publish copy-paste hoga. Local mode mein nishaan lagana bhi is qadam ko pura kar deta hai.",btn:"Connect karo",go:"connect"},
    {done:posts.length>0,title:"Pehli post likho",sub:"Caption likho, platform chuno, preview saath saath banta hai.",btn:"Post likho",go:"composer"},
    {done:posts.some(p=>p.status==="ready"||p.status==="posted"),title:"Post schedule karo",sub:"Date aur best time lagao, post ready ho jayegi.",btn:"Queue dekho",go:"queue"}];
  if(steps.every(x=>x.done)){box.innerHTML="";return;}
  if(dismissed){box.innerHTML='<p class="hintline">Shuruaat walay qadam band kiye hue hain. '
    +'<button type="button" class="plain" data-act="reopenOnboard" data-ev="click">Dobara dikhao</button></p>';return;}
  box.innerHTML=`<div class="onboard"><h2>Shuruaat, teen qadam</h2>
    <p>Ye sirf pehli baar hai. Teeno ho jayen to ye hissa khud ghayab ho jayega.</p>
    <ol>${steps.map(x=>`<li class="${x.done?"done":""}"><div class="step"><b>${esc(x.title)}</b><span>${esc(x.sub)}</span></div>
      ${x.done?'<span class="done-mark">Ho gaya</span>':`<button type="button" class="ghost small" data-act="openSection" data-ev="click" data-args='["${escArg(x.go)}"]'>${esc(x.btn)}</button>`}</li>`).join("")}</ol>
    <div class="row mt4"><button type="button" class="plain" data-act="skipOnboard" data-ev="click">Abhi nahi, skip karo</button></div></div>`;
}
function skipOnboard(){try{localStorage.setItem("sm-onboard-done","1")}catch(e){}renderOnboard();}
function reopenOnboard(){try{localStorage.removeItem("sm-onboard-done")}catch(e){}renderOnboard();}

// Composer platform chips: aam platform pehle, baqi "Saaray" ke peeche
const COMMON_PLATFORMS=["Instagram","LinkedIn Profile","Facebook Page","YouTube","TikTok","X (Twitter)","Threads"];
function renderPlatformChips(){
  const box=document.getElementById("platform-chips");if(!box)return;
  const cur=document.getElementById("p-platform").value;
  let recent=[];try{recent=JSON.parse(localStorage.getItem("sm-recent-platforms")||"[]")}catch(e){}
  const names=showAllPlatforms?PLATFORM_DEFS.map(p=>p.name)
    :[...new Set([...recent.filter(n=>PLATFORM_DEFS.some(p=>p.name===n)),...COMMON_PLATFORMS,cur])].slice(0,9);
  box.innerHTML=names.map(n=>`<button type="button" class="chipbtn" aria-pressed="${n===cur}" data-act="pickPlatform" data-ev="click" data-args='["${escArg(n)}"]'>${esc(n)}</button>`).join("")+
    `<button type="button" class="chipbtn" aria-expanded="${showAllPlatforms}" data-act="toggleAllPlatforms" data-ev="click">${showAllPlatforms?"Kam dikhao":"Saaray "+PLATFORM_DEFS.length}</button>`;
}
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
  if(!add.length)return toast("Ye hashtags pehle se lagay hain");
  const joined=(c.value.trim()?c.value.trim()+" ":"")+add.join(" ");
  const cLim=Math.min(5000,LIMITS[document.getElementById("p-platform").value]||5000); /* Cycle 23 (618) */
  if(charCount(joined)>cLim)return toast("Pehla comment "+cLim.toLocaleString("en")+" characters se lamba ho jayega, pehle kuch kam karo"); /* Cycle 15 (416) */
  c.value=joined;
  c.dispatchEvent(new Event("input"));renderPreview();toast("Hashtags lag gaye");
}
renderPlatformChips();renderAccountSelect();renderComposerWorkspace();
// workspace sirf draft mein rehta hai, agli post par chup chaap nahi lagta

// Bottom nav + Aur sheet (mobile par roz ka kaam angoothay ke paas)
const MORE_SECTIONS=[["outreach","Outreach"],["accounts","Mere accounts"],["connect","Connect karo"],
  ["analytics","Number aur growth"],["team","Meri team (employees)"],["whatsapp","WhatsApp automation"],["library","Save ki hui cheezain"]];
function syncBottom(name){
  document.querySelectorAll("#bottomnav button[data-s]").forEach(b=>
    b.classList.toggle("active",b.dataset.s===name));
  const ready=posts.filter(p=>p.status==="ready").length;
  const bn=document.getElementById("bn-queue");if(bn)bn.textContent=ready?ready+" ready":"";
  const bd=document.getElementById("bn-due");const due=dueCount();
  if(bd)bd.textContent=due?due+" outreach due":"";
  const mo=document.getElementById("more-open");if(mo)mo.setAttribute("aria-label",due?"Aur sections, "+due+" outreach follow-up due hain":"Aur sections");
}
document.querySelectorAll("#bottomnav button[data-s]").forEach(b=>
  b.addEventListener("click",()=>openSection(b.dataset.s)));
const moreSheet=document.getElementById("more-sheet");
document.getElementById("more-list").innerHTML=MORE_SECTIONS.map(([s,l])=>
  `<button type="button" class="cmd-item" data-act="closeAndOpen" data-ev="click" data-args='["more-sheet","${escArg(s)}"]'>${l}</button>`).join("")+
  `<button type="button" class="cmd-item" data-act="closeAndCmd" data-ev="click" data-args='["more-sheet"]'>Dhundo ya action karo</button>
   <button type="button" class="cmd-item" data-act="closeAndTheme" data-ev="click" data-args='["more-sheet"]'>Theme badlo</button>`;
document.getElementById("more-open").addEventListener("click",()=>moreSheet.showModal());
moreSheet.addEventListener("click",e=>{if(e.target===moreSheet)moreSheet.close();});
syncBottom("dashboard");

// Command palette Ctrl+K
const cmdDlg=document.getElementById("cmd"),cmdInput=document.getElementById("cmd-input"),cmdList=document.getElementById("cmd-list");
let cmdItems=[],cmdActive=0,cmdCache=null; // Cycle 11 (320): har harf par poori list dobara nahi banti
function cmdData(){
  const items=[];
  [["dashboard","Aaj ka haal"],["composer","Nayi post likho"],["queue","Posts ki line"],["calendar","Mahina"],
   ["outreach","Brands ko DM"],["accounts","Mere accounts"],["connect","Accounts connect karo"],
   ["analytics","Number aur growth"],["team","Meri team (employees)"],["whatsapp","WhatsApp automation"],["library","Save ki hui cheezain"]]
   .forEach(([s,l])=>items.push({label:l,where:"Section",run:()=>openSection(s)}));
  items.push({label:"Best time lagao",where:"Action",run:()=>{openSection("composer");bestTime();}});
  items.push({label:"Backup export karo",where:"Action",run:()=>exportData()});
  items.push({label:"Theme badlo",where:"Action",run:()=>themeBtn.click()});
  posts.slice().sort((a,b)=>b.id-a.id).forEach(p=>items.push({
    label:p.platform+" — "+sliceChars(p.text,60) /* Cycle 21 (559) */,sub:STATUS_LABEL[p.status]+(p.date?", "+p.date:""),
    where:"Post",run:()=>editPost(p.id)}));
  PLATFORMS.forEach((p,i)=>items.push({label:p.name+" "+p.user,where:"Account",
    run:()=>{openSection("accounts");document.getElementById("acc-search").value=p.name;renderAccounts();}}));
  outreach.forEach(o=>items.push({label:o.brand,sub:OUT_LABEL[o.status]+(isDue(o)?", follow-up due hai":""),
    where:"Brand",run:()=>{openSection("outreach");document.getElementById("o-search").value=o.brand;renderOutreach();}}));
  /* Cycle 36 (890): folded text aik dafa banta hai, har keystroke
     par 5,000 label dobara fold nahi hotay */
  items.forEach(x=>{x.folded=searchFold(x.label+" "+(x.sub||"")+" "+x.where);});
  return items;
}
function renderCmd(){
  const q=searchFold(cmdInput.value.trim()); /* Cycle 26 (682) */
  if(!cmdCache)cmdCache=cmdData();
  cmdItems=cmdCache.filter(x=>!q||(x.folded||"").includes(q)).slice(0,30); /* Cycle 36 (890) */
  cmdActive=Math.min(cmdActive,Math.max(0,cmdItems.length-1));
  cmdList.innerHTML=cmdItems.length?cmdItems.map((x,i)=>
    `<button type="button" id="cmd-opt-${i}" class="cmd-item${i===cmdActive?" active":""}" role="option" aria-selected="${i===cmdActive}" data-i="${i}">
      <span>${esc(x.label)}${x.sub?`<span class="sub2">${esc(x.sub)}</span>`:""}</span>
      <span class="where">${esc(x.where)}</span></button>`).join("")
    :'<div class="cmd-empty">Kuch nahi mila. Post ka lafz, brand ka naam ya section likh kar dekho.</div>';
  cmdList.querySelectorAll(".cmd-item").forEach(b=>b.addEventListener("click",()=>runCmd(+b.dataset.i)));
  if(cmdItems.length)cmdInput.setAttribute("aria-activedescendant","cmd-opt-"+cmdActive);
  else cmdInput.removeAttribute("aria-activedescendant");
}
function runCmd(i){const x=cmdItems[i];if(!x)return;cmdDlg.close();x.run();}
function openCmd(){cmdInput.value="";cmdActive=0;cmdCache=null;renderCmd();cmdDlg.showModal();cmdInput.focus();}
document.getElementById("cmd-open").addEventListener("click",openCmd);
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
    if(!res.ok)throw new Error(d.error||"Link kaam nahi kar raha");
    const p=d.post||{};
    document.getElementById("share-body").innerHTML=
      `<div class="pv-card"><div class="meta"><span>${esc(p.platform||"")}${p.account?" — "+esc(p.account):""}</span>`
      +`<span>${esc(p.date||"")}${p.time?" "+esc(p.time):""}${p.timezone&&p.timezone!=="Asia/Karachi"?" ("+esc(p.timezone)+")":""}</span></div>` /* Cycle 15 (409) */
      +`<div class="text">${esc(p.text||"")}</div>`
      +(p.comment?`<div class="desc mt2">Pehla comment: ${esc(p.comment)}</div>`:"")
      +(safeUrl(p.media)?`<div class="desc mt2">Media: <a href="${esc(safeUrl(p.media))}" target="_blank" rel="noopener noreferrer">${esc(p.media)}</a></div>`:"")
      +`</div>`;
    const dec={approve:"Approve kiya",changes:"Badalna hai",comment:"Comment"};
    document.getElementById("share-comments").innerHTML=(d.comments||[]).map(c=>
      `<div class="item"><div class="main"><div class="meta"><span>${esc(c.name||"Client")}</span><span>${esc(dec[c.decision]||c.decision)}</span></div>`
      +(c.body?`<div class="text">${esc(c.body)}</div>`:"")+`</div></div>`).join("");
    if(!dlg.open)dlg.showModal();
  }catch(e){
    document.getElementById("share-body").innerHTML='<div class="empty"><b>Ye link ab kaam nahi karta.</b> '+esc(e.message)+'</div>';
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
    return toast("Naam 80 aur comment 2,000 characters ke andar rakho");} /* Cycle 15 (409) */
  if(decision==="comment"&&!body){shareSending=false;shareBtns.forEach(b=>b.disabled=false);
    return toast("Pehle comment likho");}
  if(hasBadChars(name)||hasBadChars(body)){shareSending=false;shareBtns.forEach(b=>b.disabled=false); /* Cycle 36 (878) */
    return toast("Naam ya comment mein chhupay control harf hain, saada text likho");}
  try{
    const res=await fetch(shareCtx.be+"/api/share/"+encodeURIComponent(shareCtx.token)+"/comment",{
      method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({name:name,body:body,decision:decision})});
    const d=await res.json().catch(()=>({}));
    if(!res.ok)throw new Error(d.error||"Bhej nahi saka");
    document.getElementById("share-comment").value="";
    toast(d.note?d.note:decision==="approve"?(d.due_immediately?"Approve ho gaya. Is post ka waqt guzar chuka hai, ye foran due hai":d.approved_applied||d.post_status==="ready"||d.post_status==="posted"?"Approve ho gaya, shukriya":"Approve bhej diya, team admin bhi dekhega"):decision==="changes"?"Badalne wali baat bhej di":"Comment bhej diya"); /* Cycle 17 (468) + Cycle 27 (708) + Cycle 28 (718) */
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
function closeAndCmd(id){closeDialog(id);openCmd();}
function closeAndTheme(id){closeDialog(id);document.getElementById("theme-toggle").click();}
function toggleAllTimes(){showAllTimes=!showAllTimes;renderBestTimes();}
function toggleAllPlatforms(){showAllPlatforms=!showAllPlatforms;renderPlatformChips();}
function rememberPrev(el){el.dataset.prev=el.value;}
const ACTIONS={clearQueueDate,openEmployeeFromComposer,sendToEmployee,saveWhatsAppUrl,checkWhatsApp,toggleEmployeeForm,addEmployee,removeEmployee,changeEmployeeRole,editEmployee,filterByEmployee,openQueueDay,claimLocalData,clearLocalForNewUser,copyPendingInvite,pruneSelection,editBio,editBuiltinItem,editCustomItem,editInboxAccount,editOutreachDate,loadShareLinks,moveBio,reopenOnboard,revokeShareLink,setOutreachStatus,useMediaInComposer,loadConnections,loadPublishQueue,loadTeam,pickPlatform,acceptInvite,addAccountConnect,addBio,addCustomItem,addInbox,addMediaLink,addOutreach,addPost,addStat,addTagSet,addUtm,backendAuth,backendLogout,backendPull,backendPush,bestTime,bulkAdd,bulkCopy,bulkDelete,bulkStatus,calDay,calMove,cancelEdit,changePassword,changeRole,clearQueueFilters,clearSelect,closeAndCmd,closeAndOpen,closeAndTheme,closeDialog,connectPlatform,copyAllPlatforms,copyBio,copyBioLink,copyPost,copyText,createWorkspace,cycleInbox,cycleOutreach,cycleStatus,debouncedRender,delBio,delCustomItem,delInbox,delMediaLink,delOutreach,delPost,delStat,disconnectPlatform,doCopySelected,dupPost,editOutreachNote,editPost,editPostResult,editStat,enableNotifications,exportAnalyticsCSV,exportCSV,exportData,focusStatForm,forgotPassword,hookHelp,importCSV,importData,inviteMember,loadMediaPreview,movePost,openCalPost,openSection,recyclePost,refreshLiveAnalytics,rememberPrev,removeMember,renderAccounts,renderCal,renderConnect,renderInbox,renderOutreach,renderPosts,renderStats,replyInbox,resetWithToken,retryPublish,saveNote,selectAnalyticsPlatform,sendShareDecision,setAnalyticsRange,setCalView,setQueueFilter,sharePostLink,showMorePosts,skipOnboard,switchWorkspace,toggleAllPlatforms,toggleAllTimes,toggleMore,toggleQueueFilter,toggleRecycleOnly,toggleSelect,useTemplate,verifyEmailFlow};
function runAction(el,suffix){
  // Cycle 9 (249/267): aik element par do kaam hon (note focus+change)
  // to doosra data-act2 hai, duplicate attribute browser ignore kar deta
  // tha aur note save hi nahi hota tha. Ghalat act/args par chup nahi,
  // toast mein saaf wajah ati hai, async ghalti bhi yahin pakri jati hai.
  const name=el.dataset["act"+(suffix||"")];
  const fn=ACTIONS[name];
  if(!fn){toast("Ye button kaam nahi kar raha ("+name+"), page refresh karke dekho");return;}
  let args=[];
  try{args=JSON.parse(el.dataset["args"+(suffix||"")]||"[]")}
  catch(e){toast("Ye button ka data sahi nahi hai, page refresh karke dekho");return;}
  if(!Array.isArray(args)){toast("Ye button ka data sahi nahi hai, page refresh karke dekho");return;}
  args=args.map(a=>a==="$this"?el:a==="$value"?el.value:a==="$checked"?el.checked:a==="$datasetT"?el.dataset.t:a);
  try{
    const out=fn(...args);
    if(out&&typeof out.catch==="function")out.catch(err=>toast(err&&err.message?err.message:"Kaam nahi hua, dobara try karo"));
  }catch(err){toast(err&&err.message?err.message:"Kaam nahi hua, dobara try karo");}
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
    &&!(await askConfirm("Composer mein pehle se draft hai. Website wala caption lagane se draft badal jayega. Laga dein?"))){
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
    ?"Website se media/comment aa gaya hai, caption likh kar schedule kar lo"
    :media&&!cleanMedia
    ?"Website wala caption aa gaya, media link sahi nahi tha is liye nahi lagaya"
    :"Website wala caption composer mein aa gaya, ab schedule kar lo"); /* Cycle 31 (791) */
}
/* Basic-missing fixes (2026-12-12): wo cheezain jo honi chahiye theen */
(function(){
  // 1) Cross-post chips: aik caption, kai platforms ki queue
  const crossSel=new Set();
  try{const dv2=JSON.parse(localStorage.getItem("sm-composer-draft-v2")||"null");
    (window.__pendingCross||(dv2&&Array.isArray(dv2.cross)?dv2.cross:[]))
      .forEach(n=>{if(LIMITS[n])crossSel.add(n);});}catch(e){}
  function renderCross(){
    const box=document.getElementById("cross-chips");if(!box)return;
    const cur=document.getElementById("p-platform").value;
    crossSel.delete(cur);
    box.innerHTML=PLATFORM_DEFS.map(p=>{
      const on=crossSel.has(p.name),same=p.name===cur;
      return `<button type="button" class="chipbtn" aria-pressed="${on}" ${same?"disabled":""} data-cross="${esc(p.name)}">${esc(p.name)}${same?" (yehi hai)":""}</button>`;
    }).join("");
    box.querySelectorAll("[data-cross]").forEach(b=>b.addEventListener("click",()=>{
      const n=b.dataset.cross;crossSel.has(n)?crossSel.delete(n):crossSel.add(n);renderCross();
      if(window.__saveComposerDraft)window.__saveComposerDraft();
    }));
  }
  window.__renderCross=renderCross;
  window.__crossSelection=()=>[...crossSel];
  window.__setCrossSelection=arr=>{crossSel.clear();
    (Array.isArray(arr)?arr:[]).forEach(n=>{if(LIMITS[n])crossSel.add(n);});renderCross();};
  window.__clearCrossSelection=()=>{crossSel.clear();renderCross();};
  window.__crossPost=function(data,assigneeVal){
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
      const crossId=uid();
      posts.push(Object.assign(clonePost(data),{id:crossId,order:nextOrder(),platform:name,
        account:account,text:txt,server_id:null,workspace_id:null,workspace_name:""}));
      if(assigneeVal)setAssignee(crossId,assigneeVal);
      made++;
    });
    crossSel.clear();renderCross();
    const parts=[];
    if(made)parts.push(made+" platform par bhi gayi");
    if(skipped.length)parts.push(skipped.join(", ")+" par caption limit se lamba tha, wahan nahi gayi");
    if(skippedComment.length)parts.push(skippedComment.join(", ")+" par pehla comment limit se lamba tha, wahan nahi gayi"); /* Cycle 29 (741) */
    if(dup.length)parts.push(dup.join(", ")+" par yehi post pehle se thi, duplicate nahi banaya");
    if(full35.length)parts.push(full35.join(", ")+" par queue 5,000 ki had par thi, wahan nahi gayi"); /* Cycle 35 (872) */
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
      if(!(await askConfirm(p.name+" ("+p.user+") delete kar dein? Purani posts aur outreach mein ye handle likha rahega, sirf accounts list se hat jayega.")))return;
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
        return toast("Account delete save nahi hua, kuch nahi badla");}
      renderAccounts();renderConnect();refreshAccountDropdowns();renderNavCounts();
      toast("Account delete ho gaya");return;}
    const eb=e.target.closest("[data-edit-account]");
    if(eb){const i=+eb.dataset.editAccount,p=PLATFORMS[i];if(!p)return;
      const name=await askPrompt("Account ka naam",p.name);if(name===null)return;
      const userRaw39=await askPrompt("Handle / username",p.user);if(userRaw39===null)return;
      const user=userRaw39.trim();
      if(!name.trim()||!user.trim()||!hasVisible(name))return toast("Naam aur handle dono likho, dikhne wala text ho"); /* Cycle 31 (775) */
      if(charCount(name.trim())>80||charCount(user.trim())>120) /* Cycle 18 (490) */return toast("Naam 80 aur handle 120 characters ke andar rakho");
      if(hasBadChars(name)||!validHandle29(user))return toast("Handle sirf username likho, poora link ya sirf @ nahi"); /* Cycle 29 (742) */
      /* Cycle 16 (440): edit se duplicate account nahi banta */
      if(PLATFORMS.some((x,j)=>j!==i&&basePlatform(x.name)===basePlatform(p.name)&&normHandle(x.user)===normHandle(user))
        ||connections.some(c=>c.platform===basePlatform(p.name)&&normHandle(c.handle)===normHandle(user)
          &&normHandle(c.handle)!==normHandle(p.user)))
        return toast("Ye account pehle se list mein hai");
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
        return toast("Account save nahi hua, purana naam wapis lag gaya");}
      overrides[i]={name:p.name,user:p.user};store.set("sm-account-overrides",overrides);
      renderAccounts();renderConnect();refreshAccountDropdowns();toast("Account update ho gaya");return;}
    if(e.target.id==="add-account-btn"){
      const plat=await askPrompt("Platform ka naam, maslan Instagram","Instagram");if(plat===null)return;
      const userRaw39=await askPrompt("Handle / username, maslan @mera_brand","");if(userRaw39===null)return;
      const user=userRaw39.trim();
      if(!plat.trim()||!user.trim())return toast("Platform aur handle dono likho");
      const resolved=resolvePlatform(plat);
      /* Cycle 15 (407): anjaan platform wala account connect bhi
         nahi hota tha aur sync bhi girata tha, saaf mana hai */
      if(!resolved)return toast("Platform samajh nahi aya. Naam waisa likho jaisa list mein hai, maslan Instagram");
      if(charCount(user.trim())>120) /* Cycle 18 (490) */return toast("Handle 120 characters ke andar rakho");
      if(!validHandle29(user))return toast("Handle sirf username likho, poora link ya sirf @ nahi"); /* Cycle 29 (742) */
      if(PLATFORMS.some(p=>basePlatform(p.name)===resolved&&normHandle(p.user)===normHandle(user))
        ||connections.some(c=>c.platform===resolved&&normHandle(c.handle)===normHandle(user)))
        return toast("Ye account pehle se list mein hai");
      const def=PLATFORM_DEFS.find(d=>d.name===resolved);
      const acc={name:resolved+" — "+user.trim().replace(/^@+/,""),user:user.trim(),url:"",color:def?def.color:"#888"}; /* Cycle 21 (558) */
      acc.url=profileUrl(acc)||"";
      PLATFORMS.push(acc);
      if(!persistAccounts()){PLATFORMS.pop();
        renderAccounts();renderConnect();refreshAccountDropdowns();
        return toast("Account save nahi hua, add nahi kiya");}
      const savedCustom=Array.isArray(customAccounts)?customAccounts:[];
      savedCustom.push(acc);store.set("sm-custom-accounts",savedCustom);
      renderAccounts();renderConnect();refreshAccountDropdowns();
      toast("Account add ho gaya. Connect karo section se connect kar lo");return;}
    if(e.target.id==="nav-settings"){openSection("library");
      setTimeout(()=>{const el=document.getElementById("backend-anchor");if(el)el.scrollIntoView({behavior:"smooth"});},60);return;}
    if(e.target.id==="reset-data-btn"){
      if(!(await askConfirm("Saara local data saaf ho jayega: posts, outreach, analytics, sab. Pehle Export kar liya hai?")))return;
      if(!(await askConfirm("Pakka? Ye wapis nahi ayega.")))return;
      Object.keys(localStorage).filter(k=>k.startsWith("sm-")).forEach(k=>localStorage.removeItem(k));
      toast("Data saaf ho gaya, page dobara khul raha hai");setTimeout(()=>location.reload(),700);return;}

    if(["ws-rename-btn","ws-leave-btn","ws-delete-btn","delete-account-btn"].includes(e.target.id)){
      if(!backend.token)return toast("Pehle backend login karo, ye kaam server par hota hai");
      try{
        if(e.target.id==="delete-account-btn"){
          const pass=await askPrompt("Account delete karne ke liye apna password likho","","password"); /* Cycle 16 (432) */if(pass===null)return;
          if(!(await askConfirm("Backend account aur server wala data hamesha ke liye delete ho jayega. Pakka?")))return;
          await beFetch("/api/auth/me",{method:"DELETE",body:JSON.stringify({password:pass})});
          backendLogout();toast("Account delete ho gaya");return;
        }
        if(!workspaceId)return toast("Pehle workspace chuno");
        if(e.target.id==="ws-rename-btn"){
          const curWs=workspaces.find(w=>w.id===workspaceId);
          const name=await askPrompt("Workspace ka naya naam",curWs?curWs.name:"");if(name===null||!name.trim())return; /* Cycle 15 (423) */
          await beFetch("/api/workspaces/"+workspaceId,{method:"PUT",body:JSON.stringify({name:name.trim()})});
          toast("Naam badal gaya");
        }else if(e.target.id==="ws-leave-btn"){
          if(!(await askConfirm("Is team ko chor dein? Dobara invite ke baghair wapis nahi aa sako ge.")))return;
          await beFetch("/api/workspaces/"+workspaceId+"/leave",{method:"POST",body:"{}"});
          toast("Team chor di");
        }else{
          if(!(await askConfirm("Workspace delete ho jayega, team members ka access band ho jayega aur is workspace ke connected accounts disconnect ho jayenge. Posts personal ho jayengi, ready wali draft ban jayengi aur share link band ho jayenge. Pakka?")))return; /* Cycle 15 (400/423) */
          await beFetch("/api/workspaces/"+workspaceId,{method:"DELETE"});
          toast("Workspace delete ho gaya");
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
      if(!v.length)return toast("Waqt is tarah likho: 09:00, 13:00, 19:00");
      if(!store.set("sm-queue-slots",v))return;
      renderSlotHint();
      toast("Queue ke waqt save ho gaye"+(badParts.length?". Ye waqt sahi nahi thay, save nahi hue: "+badParts.slice(0,5).join(", "):"")
        +(parts.filter(x=>normTime(x)).length>24?". Sirf pehle 24 waqt save hue":""));return;}
    if(e.target.id==="queue-slot-btn"){
      const slots=cleanSlots29(store.get("sm-queue-slots",null)); /* Cycle 29 (743) */
      if(!slots.length)return toast("Pehle Library mein queue ke waqt likho");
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
      if(!time)return toast("Agla khali queue waqt nahi mila, Library mein aur waqt add karo ya date khud chuno");
      document.getElementById("p-date").value=date;document.getElementById("p-time").value=time;
      if(document.getElementById("p-status").value==="draft")document.getElementById("p-status").value="ready";
      renderPreview();saveComposerDraft();toast("Queue time lag gaya: "+date+" "+time);return;}
  });
  function renderSlotHint(){
    const slots=cleanSlots29(store.get("sm-queue-slots",null)); /* Cycle 29 (743) */
    const inp=document.getElementById("slot-times");if(inp&&!inp.value)inp.value=slots.join(", ");
    const hint=document.getElementById("slot-hint");if(hint)hint.textContent="Queue waqt: "+slots.join(", ")+" (Library se badlo)";
  }
  // 3) Media upload: sirf link tha, phone se photo chunna hi nahi tha
  const fileEl=document.getElementById("p-media-file");
  if(fileEl)fileEl.addEventListener("change",()=>{
    const f=fileEl.files&&fileEl.files[0];fileEl.value="";if(!f)return; /* Cycle 16 (438): wahi file dobara chun sakte ho */
    if(!/^(image|video)\//.test(f.type||"")||/svg/i.test(f.type||""))return toast("Sirf photo ya video file lagao, SVG file nahi chalti"); /* Cycle 36 (889) */
    if(f.size>1500000)return toast("File 1.5 MB se bari hai, browser mein save nahi hogi. Drive ka link neeche do");
    const r=new FileReader();
    r.onload=()=>{document.getElementById("p-media").value=r.result;renderPreview();saveComposerDraft();toast("Photo lag gayi: "+f.name);};
    /* Cycle 36 (889): file parhi na jaye to khamoshi nahi, saaf wajah */
    r.onerror=()=>toast("File parhi nahi gayi, doosri photo ya video try karo");
    r.onabort=()=>toast("File lagana ruk gaya, dobara try karo");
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
  renderCross();renderSlotHint();renderAccounts();refreshAccountDropdowns();
  if(window.__pendingDraft){applyComposerDraft(window.__pendingDraft);window.__pendingDraft=null;}
  const oDate=document.getElementById("o-date");
  if(oDate&&!oDate.value)oDate.value=karachiDate(); /* Cycle 21 (562) */
  applyTryIt();
})();
