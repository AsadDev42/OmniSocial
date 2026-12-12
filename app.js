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
const localDate=(d=new Date())=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const validDate=v=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(v||""))return false;const d=new Date(v+"T00:00:00");return !isNaN(d)&&localDate(d)===v};
const validTime=v=>/^([01]\d|2[0-3]):[0-5]\d$/.test(v||"");
const PLATFORM_ALIASES={instagram:"Instagram",ig:"Instagram",insta:"Instagram",linkedin:"LinkedIn Profile","linkedin profile":"LinkedIn Profile","linkedin page":"LinkedIn Page",li:"LinkedIn Profile",facebook:"Facebook Page","facebook page":"Facebook Page","facebook group":"Facebook Group",fb:"Facebook Page",youtube:"YouTube",yt:"YouTube",tiktok:"TikTok",tt:"TikTok",x:"X (Twitter)",twitter:"X (Twitter)","x (twitter)":"X (Twitter)",threads:"Threads",pinterest:"Pinterest",snapchat:"Snapchat",whatsapp:"WhatsApp Business","whatsapp business":"WhatsApp Business",telegram:"Telegram Channel","telegram channel":"Telegram Channel",discord:"Discord",reddit:"Reddit","google business":"Google Business Profile","google business profile":"Google Business Profile",bluesky:"Bluesky",mastodon:"Mastodon",tumblr:"Tumblr"};
const resolvePlatform=v=>{const k=String(v||"").trim().toLowerCase();return PLATFORM_ALIASES[k]||Object.keys(LIMITS).find(x=>x.toLowerCase()===k)||null;};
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
const charCount=t=>{const str=String(t||"");return _segmenter?[..._segmenter.segment(str)].length:[...str].length;};
const charParts=t=>_segmenter?[..._segmenter.segment(String(t||""))].map(x=>x.segment):[...String(t||"")];
const sliceChars=(t,n)=>charParts(t).slice(0,n).join("");
const daysSince=ds=>validDate(ds)?Math.floor((new Date(localDate()+"T00:00:00")-new Date(ds+"T00:00:00"))/86400000):0;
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
let editId=null,toastTimer=null,preEditDraft="";
const selectedPosts=new Set();
let showAllPlatforms=false;
const esc=s=>String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
const escArg=s=>esc(JSON.stringify(String(s??"")).slice(1,-1));
const safeUrl=u=>{try{const x=new URL(String(u));return((x.protocol==="http:"||x.protocol==="https:")&&!x.username&&!x.password)?x.href:""}catch(e){return""}}; /* Cycle 12 (333): password wala link nahi chalta */
/* Cycle 13 (346): local id uid() se banti hai jo 1 arab se bari
   hoti hai. Pehle numId usay 0 kar deta tha, is liye har local post/
   brand/message ke Edit/Copy/Delete/Status button 0 id par jatay
   thay aur kaam hi nahi karte thay. Local id safe integer tak
   chalti hai, server wali id ki had alag (serverId) hai.
   Cycle 12 (340) wali sakhti waisi hai: true/"0x1"/-5/1.5 nahi. */
const numId=v=>{const n=typeof v==="number"?v:(typeof v==="string"&&/^\d+$/.test(v.trim())?Number(v):NaN);return Number.isSafeInteger(n)&&n>=0?n:0};
const serverId=v=>{const n=numId(v);return n>=1&&n<=1000000000?n:0};
const _str=(v,n)=>String(v??"").slice(0,n||500);
const _arr=v=>Array.isArray(v)?v:[];
function dedupeIds(list){const seen=new Set();list.forEach(x=>{let id=numId(x.id);if(!id||seen.has(id))id=uid();x.id=id;seen.add(id);});return list;}
function sanitizePosts(v){const rows=dedupeIds(_arr(v).slice(0,5000).filter(x=>x&&typeof x==="object").map(x=>({id:numId(x.id),platform:normPlatform(x.platform),text:_str(x.text,70000),comment:_str(x.comment,5000),media:safeUrl(x.media),date:validDate(x.date)?x.date:"",time:validTime(x.time)?x.time:"",status:STATUS_LABEL[x.status]?x.status:"draft",recycle:[7,14,30].includes(+x.recycle)?+x.recycle:0,order:Number.isFinite(+(x.order??x.sort_order))?Math.min(100000000,Math.max(0,Math.round(+(x.order??x.sort_order)))):0,account:_str(x.account,120),workspace_id:serverId(x.workspace_id)||null,workspace_name:_str(x.workspace_name,120),server_id:serverId(x.server_id)||null,result_reach:Math.min(1000000000000,Math.max(0,Math.floor(+x.result_reach||0))),result_saves:Math.min(1000000000000,Math.max(0,Math.floor(+x.result_saves||0))),result_clicks:Math.min(1000000000000,Math.max(0,Math.floor(+x.result_clicks||0))),history:(()=>{let h=x.history;if(typeof h==="string"){try{h=JSON.parse(h)}catch(e){h=[]}}return Array.isArray(h)?h.slice(-30).map(e=>({at:_str(e&&e.at,30),what:_str(e&&e.what,120)})):[]})(),variants:(()=>{let v=x.variants;if(typeof v==="string"){try{v=JSON.parse(v)}catch(e){v={}}}return (v&&typeof v==="object"&&!Array.isArray(v))?Object.fromEntries(Object.entries(v).slice(0,19).map(([k,val])=>[String(k).slice(0,40),_str(val,3000)])):{}})() /* Cycle 12 (340): string wali history/variants bhi utni hi saaf hoti hai jitni object wali */})));
  /* Cycle 13 (369): wahi server_id do posts par ho to doosri ka
     server link toot jata hai, warna share/edit ghalat post par jata tha */
  const seenServer=new Set();rows.forEach(x=>{if(x.server_id){if(seenServer.has(x.server_id))x.server_id=null;else seenServer.add(x.server_id);}});
  return rows;}
function normBrand(v){
  let b=String(v??"").trim();
  const m=b.match(/instagram\.com\/([A-Za-z0-9._]+)/i);if(m)b=m[1];
  b=b.replace(/^@+/,"").replace(/\/+$/,"").trim();
  if(!b)return"";
  if(!/\s/.test(b))return"@"+b.toLowerCase().slice(0,60);
  return b.replace(/\s+/g," ").slice(0,120);
}
function sanitizeOutreach(v){const rows=dedupeIds(_arr(v).slice(0,5000).filter(x=>x&&typeof x==="object").map(x=>{
  const status=OUT_ORDER.includes(x.status)?x.status:"sent";
  const date=validDate(x.date)?x.date:localDate();
  let rawDates=(x.statusDates&&typeof x.statusDates==="object"&&!Array.isArray(x.statusDates))?x.statusDates:(x.status_dates&&typeof x.status_dates==="object"?x.status_dates:{});
  if(typeof x.status_dates==="string"){try{const parsed=JSON.parse(x.status_dates);if(parsed&&typeof parsed==="object"&&!Array.isArray(parsed))rawDates=parsed;}catch(e){}}
  const statusDates={};OUT_ORDER.forEach(k=>{if(validDate(rawDates[k]))statusDates[k]=rawDates[k];});
  if(!statusDates.sent)statusDates.sent=date;
  if(!statusDates[status])statusDates[status]=validDate(x.statusDate||x.status_date)?(x.statusDate||x.status_date):date;
  return{id:numId(x.id),brand:normBrand(x.brand),from:_str(x.from||x.from_account||"@pixel_2tech",60),date:date,status:status,statusDate:statusDates[status],statusDates:statusDates,note:_str(x.note,1000),website_issue:_str(x.website_issue,1000),reply:_str(x.reply,1000),next_action:_str(x.next_action,500)};
}).filter(x=>x.brand));
  /* Cycle 13 (369): duplicate brand import mein reh jaye to poora
     sync ruk jata tha, pehla record rehta hai */
  const seenBrand=new Set();return rows.filter(x=>{const k=x.brand.toLowerCase();
    if(seenBrand.has(k))return false;seenBrand.add(k);return true;});}
function sanitizeStats(v){
  // Cycle 6 (212): aik platform+tareekh+account ka aik hi record, aakhri jeet-ta hai
  const byKey=new Map();
  _arr(v).slice(0,5000).filter(x=>x&&typeof x==="object").forEach(x=>{
    // Cycle 10 (287): mustaqbil ka ya be-had bara record yahan bhi
    // nahi rukta, warna latest ban kar chart aur sync dono kharab hotay thay
    /* Cycle 13 (354): ghalat platform Instagram aur ghalat date aaj
       ban jati thi, jhoota record chart mein aa jata tha. Ab drop hai. */
    if(!resolvePlatform(x.platform)||!validDate(x.date)||x.date>localDate())return;
    const cap=(n,max)=>Math.min(max,Math.max(0,Math.floor(+n||0)));
    const row={date:x.date,platform:resolvePlatform(x.platform),account:_str(x.account,120),followers:cap(x.followers,1000000000000),reach:cap(x.reach,1000000000000),engagement:cap(x.engagement,1000000000000),posts_count:cap(x.posts_count??x.posts,1000000000),source:["manual","mcp","bulkpublish","upload-post","postfast","api"].includes(x.source)?x.source:"manual"};
    byKey.set(row.platform+"|"+row.date+"|"+row.account.replace(/^@+/,"").toLowerCase(),row);}); /* Cycle 14 (380) */
  return [...byKey.values()];}
const INBOX_LABEL={new:"Naya",read:"Parha",replied:"Jawab diya",closed:"Band"};
function sanitizeInbox(v){return dedupeIds(_arr(v).slice(0,5000).filter(x=>x&&typeof x==="object"&&_str(x.message,5000).trim()).map(x=>({id:numId(x.id),platform:resolvePlatform(x.platform)||"",account:_str(x.account,120),sender:_str(x.sender,120),message:_str(x.message,5000),reply:_str(x.reply,5000),status:INBOX_LABEL[x.status]?x.status:"new",received_at:validDate(x.received_at)?x.received_at:localDate()})));}
function sanitizeBio(v){return _arr(v).slice(0,1000).filter(x=>x&&typeof x==="object"&&safeUrl(x.url)).map((x,i)=>({name:_str(x.name,120),url:safeUrl(x.url),sort:Number.isFinite(+x.sort)?Math.min(100000,Math.max(0,Math.round(+x.sort))):i})).sort((a,b)=>a.sort-b.sort);} /* Cycle 13 (354): sort had se bahar ho to sync nahi girta */
function sanitizeNotes(v){const out={};if(v&&typeof v==="object"&&!Array.isArray(v))Object.keys(v).slice(0,50).forEach(k=>out[_str(k,40)]=_str(v[k],500));return out;}
const connKey=(platform,handle)=>platform+"|"+handle;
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
  PLATFORMS.filter(x=>basePlatform(x.name)===platform).forEach(x=>{
    const h=isPlaceholderHandle(x.user)?(PLATFORM_DEFS.find(d=>d.name===platform)||{}).who:x.user;
    if(h&&!out.includes(h))out.push(h);});
  if(typeof connections!=="undefined")connections.filter(c=>c.platform===platform&&c.handle).forEach(c=>{if(!out.includes(c.handle))out.push(c.handle);});
  if(!out.length)out.push(defaultAccountFor(platform));
  return out;
}
function sanitizeConnected(v){
  const out={};
  if(!v||typeof v!=="object")return out;
  Object.keys(v).slice(0,500).forEach(k=>{
    if(!v[k])return;
    /* Cycle 13 (369): anjaan platform/handle wala nishaan ginati
       phula deta tha, sirf asal platform aur had wala handle rehta hai */
    if(k.includes("|")){const [plat,...rest]=k.split("|");const handle=rest.join("|");
      if(PLATFORM_DEFS.some(x=>x.name===plat)&&handle&&handle.length<=120)out[k]=true;return;}
    // Purana format: sirf platform naam tha. Us platform ke default account par lagao.
    const plat=k==="Facebook"?"Facebook Page":k==="LinkedIn"?"LinkedIn Profile":k==="Telegram"?"Telegram Channel":k;
    if(PLATFORM_DEFS.some(x=>x.name===plat))out[connKey(plat,defaultAccountFor(plat))]=true;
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
function sanitizeCustom(v){const seen=new Set();return _arr(v).filter(x=>x&&typeof x==="object"&&_str(x.name,120).trim()&&_str(x.content,5000).trim()).slice(0,500)
  .map(x=>({kind:["hashtag","prompt","template","note"].includes(x.kind)?x.kind:"hashtag",name:_str(x.name,120),content:_str(x.content,5000)}))
  .filter(x=>{const k=x.kind+"\n"+x.name.toLowerCase();if(seen.has(k))return false;seen.add(k);return true;});}
function sanitizeMedia(v){const seen=new Set();return _arr(v).filter(x=>x&&typeof x==="object"&&safeUrl(x.url)).slice(0,500)
  .map(x=>({name:_str(x.name,113),url:safeUrl(x.url)}))
  .filter(x=>{const k=x.name.toLowerCase();if(!x.name.trim()||seen.has(k))return false;seen.add(k);return true;});}
let customItems=sanitizeCustom(store.get("sm-custom",[]));
let mediaLinks=sanitizeMedia(store.get("sm-media",[]));
/* Cycle 13 (353): duplicate/recycle copy purani post ka result
   (reach/saves/clicks) saath le jati thi, nayi draft par purana
   number dikhta tha. Copy hamesha khali result se shuru hoti hai. */
const clonePost=p=>Object.assign({},p,{
  result_reach:0,result_saves:0,result_clicks:0,
  history:Array.isArray(p.history)?JSON.parse(JSON.stringify(p.history)):[],
  variants:p.variants&&typeof p.variants==="object"?Object.assign({},p.variants):{}});
const addHistory=(p,what)=>{if(!Array.isArray(p.history))p.history=[];p.history.push({at:localDate(),what:what});p.history=p.history.slice(-30);};
const nextOrder=()=>posts.reduce((m,x)=>Math.max(m,+x.order||0),-1)+1;
function snapshotAll(){return JSON.parse(JSON.stringify({posts:posts,outreach:outreach,stats:stats,bio:bio,notes:notes,connected:connected,customItems:customItems,mediaLinks:mediaLinks,inbox:inbox}));}
function restoreAll(snap){posts=snap.posts;outreach=snap.outreach;stats=snap.stats;bio=snap.bio;notes=snap.notes;connected=snap.connected;if(snap.customItems)customItems=snap.customItems;if(snap.mediaLinks)mediaLinks=snap.mediaLinks;if(snap.inbox)inbox=snap.inbox;}
function saveAll(){
  // Cycle 6 (213): pehle temp keys, phir asal. Beech mein fail ho to
  // purana data aadha naya aadha purana nahi banta.
  const pairs=[["sm-posts",posts],["sm-outreach",outreach],["sm-stats",stats],["sm-bio",bio],["sm-notes",notes],["sm-connected",connected],["sm-custom",customItems],["sm-media",mediaLinks],["sm-inbox",inbox]];
  for(const [k,v] of pairs)if(!store.set(k+"-tmp",v))return false;
  try{localStorage.setItem("sm-save-marker","1")}catch(e){return false}
  for(const [k,v] of pairs)if(!store.set(k,v))return false;
  try{localStorage.removeItem("sm-save-marker")}catch(e){}
  pairs.forEach(([k])=>{try{localStorage.removeItem(k+"-tmp")}catch(e){}});
  return true;}
function preserveFocus(fn){const a=document.activeElement;const key=a&&a.dataset?a.dataset.fkey:null;fn();
  if(key){const el=document.querySelector('[data-fkey="'+key+'"]');if(el)el.focus({preventScroll:true});}}
function resetEditUI(){editId=null;preEditDraft="";const c=document.getElementById("cancel-edit");if(c)c.hidden=true;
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
  setCount("nav-queue",posts.length?plural(posts.length,"post","posts")+(ready?", "+ready+" ready":""):"");
  const due=dueCount();
  setCount("nav-outreach",(due?due+" due":"")+(freshInbox?(due?", ":"")+freshInbox+" naya jawab":"")||(outreach.length?plural(outreach.length,"brand","brands"):""));
  setCount("nav-connect",connectedAccountCount()+"/"+PLATFORMS.length+" accounts");
  const today=localDate();
  const upcoming=posts.filter(p=>p.status!=="posted"&&p.date&&p.date>=today).length;
  setCount("nav-calendar",upcoming?upcoming+" anay wali":"");
  setCount("nav-accounts",PLATFORMS.length+" accounts");
  setCount("nav-analytics",stats.length?plural(stats.length,"record","records"):"");
  setCount("nav-library",(bio.length+TAGSETS.length+PROMPTS.length+customItems.length+mediaLinks.length)+" cheezain");
  let draft="";try{draft=localStorage.getItem("sm-composer-draft")||""}catch(e){}
  setCount("nav-composer",draft.trim()?"draft save hai":"");
}

document.getElementById("nav").addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b)return;
  document.querySelectorAll("nav button").forEach(x=>{x.classList.remove("active");x.removeAttribute("aria-current")});
  b.classList.add("active");b.setAttribute("aria-current","page");
  document.querySelectorAll(".section").forEach(x=>x.classList.remove("active"));
  const secEl=document.getElementById("s-"+b.dataset.s);if(secEl)secEl.classList.add("active");
  // Cycle 6 (124): sirf khula section render hota hai
  ({dashboard:renderDash,queue:renderPosts,calendar:renderCal,outreach:renderOutreach,
    accounts:renderAccounts,analytics:renderStats,library:()=>{renderBio();renderLibrary();renderMediaLinks();renderCustomItems();}}[b.dataset.s]||(()=>{}))();
  if(b.dataset.s==="connect")loadConnections();
  if(b.dataset.s==="team")loadTeam();
  if(b.dataset.s==="queue")loadPublishQueue();
  if(b.dataset.s==="composer")renderComposerWorkspace();
  syncBottom(b.dataset.s);history.replaceState(null,"","#"+b.dataset.s);window.scrollTo({top:0});
});
function openSection(name){const b=[...document.querySelectorAll("nav button[data-s]")].find(x=>x.dataset.s===name);if(b)b.click();} /* Cycle 12 (339): ghalat hash selector gira nahi sakta */
window.addEventListener("hashchange",()=>openSection(location.hash.slice(1)));

function postHTML(p,selectable){
  return `<div class="item${selectable&&selectedPosts.has(p.id)?" selected":""}" data-post-id="${numId(p.id)}">${selectable?`<input type="checkbox" class="pick" aria-label="Post select karo" ${selectedPosts.has(p.id)?"checked":""} data-act="toggleSelect" data-ev="change" data-args='[${numId(p.id)},"$checked"]'>`:""}<span class="draghandle" draggable="true" title="Drag karke order badlo, ya upar neeche walay button istemal karo" aria-hidden="true">⠿</span><div class="main">
    <div class="meta"><span>${esc(p.platform)}${p.account?" — "+esc(p.account):""}</span>${p.workspace_id?`<span class="badge review">Team: ${esc(p.workspace_name||("workspace "+p.workspace_id))}</span>`:""}<span>${esc({post:"Post",reel:"Reel/Short",story:"Story",carousel:"Carousel",video:"Video",text:"Text"}[p.post_type]||"Post")}</span><span>${esc(p.date||"date nahi lagi")}${p.time?" "+esc(p.time):""}</span>${p.date&&p.date<localDate()&&p.status!=="posted"?'<span class="badge due">Date guzar gayi</span>':""}<span class="badge ${esc(p.status)}">${STATUS_LABEL[p.status]||esc(p.status)}</span></div>
    <div class="text">${esc(p.text)}</div>
    ${p.comment?`<div class="desc mt2">Pehla comment: ${esc(p.comment)}</div>`:""}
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
      <button type="button" data-act="editPostResult" data-ev="click" data-args='[${numId(p.id)}]'>Result likho (reach/saves/clicks)</button>
      <button type="button" data-act="sharePostLink" data-ev="click" data-args='[${numId(p.id)}]'>Client ko dikhao (share link)</button>
      <button type="button" data-act="movePost" data-ev="click" data-args='[${numId(p.id)},-1]'>Queue mein upar</button>
      <button type="button" data-act="movePost" data-ev="click" data-args='[${numId(p.id)},1]'>Queue mein neeche</button>
      <button type="button" class="danger" data-act="delPost" data-ev="click" data-args='[${numId(p.id)}]'>Delete karo</button>
    </div>
  </div></div>`;
}
function manualOrder(){
  return [...posts].sort((a,b)=>((a.order||0)-(b.order||0))||((a.date||"9999")<(b.date||"9999")?-1:1)||(a.id-b.id));
}
function saveOrder(list){
  list.forEach((p,i)=>{const real=posts.find(x=>x.id===p.id);if(real)real.order=i;});
  return store.set("sm-posts",posts);
}
function movePost(id,dir){
  const list=manualOrder();const i=list.findIndex(p=>p.id===id);const j=i+dir;
  if(i<0||j<0||j>=list.length)return toast(dir<0?"Ye sab se upar hai":"Ye sab se neeche hai");
  const t=list[i];list[i]=list[j];list[j]=t;
  const saved=saveOrder(list);
  const sortEl=document.getElementById("q-sort");if(sortEl)sortEl.value="manual";
  preserveFocus(()=>{renderPosts();renderDash();});
  if(saved)toast("Order badal gaya");
}
function reorderPost(dragId,targetId){
  if(dragId===targetId)return;
  const list=manualOrder();
  const from=list.findIndex(p=>p.id===dragId),to=list.findIndex(p=>p.id===targetId);
  if(from<0||to<0)return;
  const moved=list.splice(from,1)[0];list.splice(to,0,moved);
  const saved=saveOrder(list);
  const sortEl=document.getElementById("q-sort");if(sortEl)sortEl.value="manual";
  renderPosts();renderDash();if(saved)toast("Order save ho gaya");
}
function renderDash(){
  const now=new Date();
  document.getElementById("dash-title").textContent="Aaj ka haal";
  const counts={draft:0,review:0,ready:0,posted:0};
  posts.forEach(p=>counts[p.status]=(counts[p.status]||0)+1);
  const due=dueCount();
  const dateStr=now.toLocaleString("en",{weekday:"long",day:"numeric",month:"long"});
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
  const next=posts.filter(p=>p.status!=="posted").sort((a,b)=>((a.date||"9999")+(a.time||"99:99"))<((b.date||"9999")+(b.time||"99:99"))?-1:1).slice(0,4);
  document.getElementById("dash-next").innerHTML=next.length?next.map(postHTML).join(""):
    '<div class="empty"><b>Koi post nahi hai.</b> Pehli post likho, do minute lagtay hain.<div class="emptyact"><button type="button" class="btn" data-act="openSection" data-ev="click" data-args=\'[\"composer\"]\'>Post likho</button></div></div>';
  const dueList=outreach.filter(isDue).sort((a,b)=>a.date<b.date?-1:1);
  document.getElementById("dash-due").innerHTML=dueList.length?dueList.map(outreachHTML).join(""):
    '<div class="empty"><b>Koi follow-up due nahi hai.</b> Teesray din wala hisaab yahin nazar ayega.</div>';
  renderChart("dash-chart");
  const recent=[...outreach].sort((a,b)=>((b.statusDate||b.date)>(a.statusDate||a.date)?1:-1)).slice(0,4);
  document.getElementById("dash-outreach").innerHTML=recent.length?recent.map(outreachHTML).join(""):
    '<div class="empty"><b>Abhi koi brand add nahi hua.</b> Aaj jin brands ko DM bhejo, yahan likh do.<div class="emptyact"><button type="button" class="ghost" data-act="openSection" data-ev="click" data-args=\'[\"outreach\"]\'>Brand add karo</button></div></div>';
  renderOnboard();renderNavCounts();
}
function latestStats(){
  const by={};
  stats.forEach(x=>{const k=x.platform+"|"+(x.account||"");const cur=by[k];
    if(!cur||String(x.date||"")>=String(cur.date||""))by[k]=x;});
  return Object.keys(by).map(k=>by[k]);
}
function renderChart(elId){
  const el=document.getElementById(elId);if(!el)return;
  const rows=latestStats();
  if(!rows.length){el.innerHTML='<div class="empty"><b>Abhi koi number nahi hai.</b> Followers likho, chart yahin ban jayega.<div class="emptyact"><button type="button" class="ghost" data-act="openSection" data-ev="click" data-args=\'[\"analytics\"]\'>Number likho</button></div></div>';return;}
  // Cycle 6 (10): bar pichlay record se growth dikhata hai, kul followers
  // nahi, taake bara platform chhotay ko daba na de
  const growth=rows.map(x=>{
    const series=stats.filter(y=>y.platform===x.platform&&(y.account||"")===(x.account||"")).slice().sort((a,b)=>a.date<b.date?-1:1);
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
function dayLabel(ds){
  if(!ds)return "Date nahi lagi";
  const t=localDate();const d=new Date(t+"T00:00:00");d.setDate(d.getDate()+1);
  if(ds===t)return "Aaj";if(ds===localDate(d))return "Kal";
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
function renderBulkBar(){
  const bar=document.getElementById("bulkbar");if(!bar)return;
  const n=[...selectedPosts].filter(id=>posts.some(p=>p.id===id)).length;
  bar.classList.toggle("show",n>0);
  bar.innerHTML=n?`<span class="n">${plural(n,"post select hai","posts select hain")}</span>
    <button type="button" class="ghost small" data-act="bulkStatus" data-ev="click" data-args='["ready"]'>Ready karo</button>
    <button type="button" class="ghost small" data-act="bulkStatus" data-ev="click" data-args='["posted"]'>Posted karo</button>
    <button type="button" class="ghost small" data-act="bulkStatus" data-ev="click" data-args='["draft"]'>Draft karo</button>
    <button type="button" class="ghost small" data-act="bulkCopy" data-ev="click">Copy karo</button>
    <button type="button" class="ghost small" data-act="bulkDelete" data-ev="click">Delete karo</button>
    <button type="button" class="plain" data-act="clearSelect" data-ev="click">Selection saaf karo</button>`:"";
}
function renderPosts(){
  const q=(document.getElementById("q-search").value||"").trim().toLowerCase();
  const f=document.getElementById("q-filter").value||"";
  const pf=(document.getElementById("q-platform")||{}).value||"";
  const sort=(document.getElementById("q-sort")||{}).value||"date";
  const byDateTime=(a,b)=>((a.date||"9999")+(a.time||"99:99"))<((b.date||"9999")+(b.time||"99:99"))?-1:((a.date||"9999")+(a.time||"99:99"))>((b.date||"9999")+(b.time||"99:99"))?1:0;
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
  list=list.filter(p=>(!f||p.status===f)&&(!pf||p.platform===pf)&&(!recycleOnly||p.recycle)&&(!wf||(wf==="personal"?!p.workspace_id:String(p.workspace_id)===wf))&&(!q||p.text.toLowerCase().includes(q)||p.platform.toLowerCase().includes(q)||(p.account||"").toLowerCase().includes(q)||(p.workspace_name||"").toLowerCase().includes(q)||(p.comment||"").toLowerCase().includes(q)||STATUS_LABEL[p.status].toLowerCase().includes(q)) /* Cycle 13 (371): account/team naam se bhi dhundo */);
  if(recycleOnly&&list.length)list=[...list];
  if(!list.length){
    document.getElementById("posts").innerHTML=!posts.length?
      '<div class="empty"><b>Queue bilkul khali hai.</b> Pehli post likho, do minute lagtay hain.<div class="emptyact"><button type="button" class="btn" data-act="openSection" data-ev="click" data-args=\'[\"composer\"]\'>Post likho</button></div></div>':
      '<div class="empty"><b>Is search ya filter par kuch nahi mila.</b> Posts queue mein hain, bas ye filter tang hai.<div class="emptyact"><button type="button" class="ghost" data-act="clearQueueFilters" data-ev="click">Search aur filter saaf karo</button></div></div>';
  }else if(sort==="date"){
    let html="",lastKey=null;
    list.forEach(p=>{
      const key=p.date&&p.date<localDate()&&p.status!=="posted"?"past":(p.date||"none");
      if(key!==lastKey){lastKey=key;const n=list.filter(x=>(x.date&&x.date<localDate()&&x.status!=="posted"?"past":(x.date||"none"))===key).length;
        html+=`<div class="daygroup">${esc(dayLabel(key==="past"?"2000-01-01":p.date))}<span>${plural(n,"post","posts")}${p.date&&key!=="past"?" — "+esc(p.date):""}</span></div>`;}
      html+=postHTML(p,true);
    });
    document.getElementById("posts").innerHTML=html;
  }else{
    document.getElementById("posts").innerHTML=list.map(p=>postHTML(p,true)).join("");
  }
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
function resetComposerSettings(){
  document.getElementById("p-date").value="";document.getElementById("p-time").value="";
  document.getElementById("p-status").value="draft";document.getElementById("p-recycle").value="0";
  document.getElementById("p-media").value="";document.getElementById("p-comment").value="";document.getElementById("p-variant-x").value="";document.getElementById("p-variant-li").value="";
}
function cancelEdit(){
  const stash=preEditDraft;resetEditUI();resetComposerSettings();
  const t=document.getElementById("p-text");t.value=stash||"";
  try{stash?localStorage.setItem("sm-composer-draft",stash):localStorage.removeItem("sm-composer-draft")}catch(e){}
  fieldError("");updateCount();renderPreview();renderNavCounts();
  toast(stash?"Edit cancel ho gaya, purana draft wapis lag gaya":"Edit cancel ho gaya");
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
  let rememberedWs="";try{rememberedWs=localStorage.getItem("sm-composer-workspace")||""}catch(e){}
  const wanted=cur||rememberedWs;
  if([...sel.options].some(o=>o.value===wanted))sel.value=wanted;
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
  const textEl=document.getElementById("p-text"),text=textEl.value.trim();
  const plat=document.getElementById("p-platform").value,lim=LIMITS[plat]||2200;
  if(!text)return fieldError("Pehle caption likho, khali post queue mein nahi jayegi.",textEl);
  if(charCount(text)>lim)return fieldError(plat+" ki limit "+lim.toLocaleString("en")+" characters hai, caption "+(charCount(text)-lim)+" zyada hai. Chhota karo ya platform badlo.",textEl);
  const mediaEl=document.getElementById("p-media");
  if(mediaEl.value.trim()&&!safeUrl(mediaEl.value.trim())&&!/^data:(image|video)\//.test(mediaEl.value.trim()))return fieldError("Media link http ya https se shuru hona chahiye, warna link kaam nahi karega.",mediaEl);
  const commentEl=document.getElementById("p-comment");
  if(charCount(commentEl.value.trim())>2200)return fieldError("Pehla comment 2,200 characters se zyada hai, platform par kat jayega. Chhota karo.",commentEl);
  const statusVal=document.getElementById("p-status").value,dateVal=document.getElementById("p-date").value;
  const timeVal=document.getElementById("p-time").value;
  if(statusVal==="ready"&&!dateVal)return fieldError("Ready post ki date lazmi hai, warna schedule kab chalega?",document.getElementById("p-date"));
  if(statusVal==="posted"&&dateVal&&dateVal>localDate())return fieldError("Posted post ki date mustaqbil ki nahi ho sakti. Schedule karna hai to Ready rakho.",document.getElementById("p-date")); /* Cycle 13 (352) */
  if(dateVal&&!validDate(dateVal))return fieldError("Date sahi nahi hai.",document.getElementById("p-date"));
  if(timeVal&&!validTime(timeVal))return fieldError("Time sahi nahi hai, ghanta 00-23 aur minute 00-59 rakho.",document.getElementById("p-time"));
  fieldError("");
  if(!editId&&posts.some(x=>x.text===text&&x.platform===plat)&&!(await askConfirm("Yehi caption is platform par pehle se queue mein hai. Phir bhi add kar dein?")))return;
  const accountVal=document.getElementById("p-account").value||defaultAccountFor(plat);
  const wsVal=document.getElementById("p-workspace").value;
  const wsId=wsVal?+wsVal:null;
  const wsObj=workspaces.find(w=>w.id===wsId);
  const editingPost=editId?posts.find(x=>x.id===editId):null;
  const variants={};
  const vx=document.getElementById("p-variant-x").value.trim(),vl=document.getElementById("p-variant-li").value.trim();
  if(vx)variants["X (Twitter)"]=vx; if(vl)variants["LinkedIn Profile"]=vl;
  const data={platform:plat,account:accountVal,date:dateVal,time:timeVal,status:statusVal,
    text:text,media:mediaEl.value.trim(),comment:commentEl.value.trim(),recycle:+document.getElementById("p-recycle").value,
    workspace_id:wsId,workspace_name:wsObj?wsObj.name:"",variants:variants,post_type:(document.getElementById("p-type")||{}).value||"post",timezone:(document.getElementById("p-tz")||{}).value||"Asia/Karachi",
    history:editingPost&&Array.isArray(editingPost.history)?editingPost.history.slice():[]};
  addHistory(data,editId?"Post edit hui":"Post bani ("+STATUS_LABEL[statusVal]+")");
  if(data.status==="posted"&&!data.date)data.date=localDate();
  // Team post: server par jati hai, approval rule wahi lagta hai (issue 50)
  if(wsId||(editingPost&&editingPost.server_id)){
    if(!backend.token)return fieldError("Team post ke liye backend login lazmi hai. Library mein login karo, ya post personal rakho.",document.getElementById("p-workspace"));
    if(wsObj&&wsObj.role==="viewer")return fieldError("Viewer post nahi bana sakta. Admin se role badalwao.",document.getElementById("p-workspace"));
    if(wsObj&&wsObj.role==="editor"&&["ready","posted"].includes(data.status))
      return fieldError("Editor post ko review mein bhej sakta hai. Ready admin ya owner karega, status Review kar do.",document.getElementById("p-status"));
    const btn=document.getElementById("add-post-btn");btn.disabled=true;
    try{
      const payload={platform:data.platform,account:data.account,text:data.text,comment:data.comment,
        media:data.media,date:data.date,time:data.time,status:data.status,recycle:data.recycle,history:JSON.stringify(data.history),variants:JSON.stringify(data.variants),
        workspace_id:wsId,sort_order:editingPost?Math.max(0,Math.round(+editingPost.order||0)):nextOrder()};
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
        btn.textContent="Post update karo";btn.disabled=false;
        toast("Post server par save ho gayi, browser mein save nahi hui. Dobara dabao ge to yehi post update hogi, nayi nahi banegi");
        return;}
      resetEditUI();resetComposerSettings();
      textEl.value=preEditDraft||"";
      try{preEditDraft?localStorage.setItem("sm-composer-draft",preEditDraft):localStorage.removeItem("sm-composer-draft")}catch(e){}
      updateCount();renderPreview();renderPosts();renderDash();
      toast(wsId?"Team post save ho gayi ("+STATUS_LABEL[data.status]+")":"Post personal ho gayi");
    }catch(e){fieldError("Team post save nahi hui: "+e.message);}
    btn.disabled=false;
    return;
  }
  const snapshot=JSON.parse(JSON.stringify(posts)),prevEdit=editId,stash=preEditDraft;
  const wasPosted=editId?(posts.find(x=>x.id===editId)||{}).status==="posted":false;
  let msg;
  if(editId){const cur=posts.find(x=>x.id===editId);
    if(cur){Object.assign(cur,data);msg="Post update ho gayi";}else{posts.push(Object.assign({id:uid(),order:nextOrder()},data));msg="Wo post ab queue mein nahi thi, nayi ban gayi hai";}}
  else{posts.push(Object.assign({id:uid(),order:nextOrder()},data));msg="Queue mein aa gayi";}
  if(!editId&&window.__crossPost){const cr=window.__crossPost(data);if(cr)msg=msg+" + "+cr;}
  if(data.status==="posted"&&data.recycle&&!wasPosted){
    const d=new Date(data.date+"T00:00:00");d.setDate(d.getDate()+data.recycle);
    const target=localDate(d);
    if(!posts.some(x=>x.status==="draft"&&x.platform===data.platform&&x.text===data.text&&x.date===target))
      posts.push(Object.assign(clonePost(data),{id:uid(),order:nextOrder(),status:"draft",date:target}));
  }
  if(!store.set("sm-posts",posts)){posts=snapshot;editId=prevEdit;renderPosts();renderDash();return;}
  resetEditUI();resetComposerSettings();
  textEl.value=stash||"";
  try{stash?localStorage.setItem("sm-composer-draft",stash):localStorage.removeItem("sm-composer-draft")}catch(e){}
  updateCount();renderPreview();renderPosts();renderDash();
  toast(msg+(stash?". Purana draft wapis lag gaya":""));
}
async function editPost(id){
  const p=posts.find(x=>x.id===id);if(!p)return toast("Ye post ab nahi mili");
  const curText=document.getElementById("p-text").value;
  if(editId&&editId!==id&&curText.trim()&&!(await askConfirm("Aik post ki edit chal rahi hai, wo chor kar ye wali khol dein?")))return;
  if(!editId&&curText.trim()&&curText.trim()!==p.text)preEditDraft=curText;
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
  if(document.getElementById("p-type"))document.getElementById("p-type").value=p.post_type||"post";
  if(document.getElementById("p-tz")&&p.timezone)document.getElementById("p-tz").value=p.timezone;
  document.getElementById("p-variant-x").value=(p.variants&&p.variants["X (Twitter)"])||"";
  document.getElementById("p-variant-li").value=(p.variants&&p.variants["LinkedIn Profile"])||"";
  document.querySelector('[data-s="composer"]').click();updateCount();renderPreview();
  document.getElementById("p-text").focus();
}
function dupPost(id){const p=posts.find(x=>x.id===id);if(!p)return toast("Ye post ab nahi mili");
  posts.push(Object.assign(clonePost(p),{id:uid(),order:nextOrder(),status:"draft",server_id:null,workspace_id:null,workspace_name:""}));
  if(!store.set("sm-posts",posts)){posts.pop();return;}
  renderPosts();renderDash();toast("Copy ban gayi, draft mein hai");}
function copyPost(id){const p=posts.find(x=>x.id===id);if(!p)return toast("Ye post ab nahi mili");const own=(p.variants&&p.variants[p.platform])||p.text;copyText(own+ /* Cycle 14 (382): apnay platform ki variant copy hoti hai */(p.comment?"\n\nPehla comment: "+p.comment:""),"Caption copy ho gaya");}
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
    try{await beFetch("/api/posts/"+p.server_id,{method:"PUT",
      body:JSON.stringify({result_reach:reach,result_saves:saves,result_clicks:clicks})});}
    catch(e){return toast("Result server par save nahi hua: "+e.message);}
  }
  const before={r:p.result_reach,s:p.result_saves,c:p.result_clicks};
  p.result_reach=reach;p.result_saves=saves;p.result_clicks=clicks;
  addHistory(p,"Result likha: reach "+reach+", saves "+saves+", clicks "+clicks);
  if(!store.set("sm-posts",posts)){p.result_reach=before.r;p.result_saves=before.s;p.result_clicks=before.c;return;}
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
  }catch(e){toast("Share link nahi bana: "+e.message);}
}
function copyAllPlatforms(){
  const t=document.getElementById("p-text").value.trim();if(!t)return toast("Pehle caption likho");
  const box=document.getElementById("copy-options");
  box.innerHTML=Object.keys(LIMITS).map(k=>{
    const cut=charCount(t)>LIMITS[k]; // Cycle 11 (305): emoji aik character
    return `<label class="copy-pick-row"><input type="checkbox" class="copy-pick" value="${esc(k)}" checked> ${esc(k)} <span class="meta-text">${LIMITS[k]} chars${cut?", caption katega":""}</span></label>`;}).join("");
  box.querySelectorAll(".copy-pick").forEach(c=>c.addEventListener("change",paintCopyPreview));
  paintCopyPreview();
  document.getElementById("copy-dialog").showModal();
}
function copySelectedText(){
  const t=document.getElementById("p-text").value.trim();
  const cm=document.getElementById("p-comment").value.trim();
  const variants={"X (Twitter)":document.getElementById("p-variant-x").value.trim(),
    "LinkedIn Profile":document.getElementById("p-variant-li").value.trim()};
  const picks=[...document.querySelectorAll(".copy-pick:checked")].map(c=>c.value);
  return picks.map(k=>`--- ${k} (${LIMITS[k]} chars) ---\n${sliceChars(variants[k]||t,LIMITS[k])}${cm?"\n\nPehla comment: "+cm:""}`).join("\n\n");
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
  const first=t.split("\n")[0].replace(/[.?!]+$/,"");
  const rest=t.split("\n").slice(1).join("\n");
  const options=[first+".", "Ruko, "+first.charAt(0).toLowerCase()+first.slice(1)+".",
    first+" — ye raha asal tareeqa."];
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
  if(next==="posted"&&p.date&&p.date>localDate())return toast("Ye post mustaqbil ki hai, posted nahi ho sakti. Date anay par posted karo");
  if(p.workspace_id&&p.server_id){
    if(!backend.token)return toast("Team post ka status badalne ke liye backend login karo");
    try{
      await beFetch("/api/posts/"+p.server_id,{method:"PUT",body:JSON.stringify({status:next})});
    }catch(e){return toast(e.message);}
    const prevStatus=p.status;
    p.status=next;addHistory(p,"Status "+STATUS_LABEL[prevStatus]+" se "+STATUS_LABEL[next]);
    if(next==="posted"&&!p.date)p.date=localDate();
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
    if(!p.date)p.date=localDate();
    if(p.recycle){const d=new Date(p.date+"T00:00:00");d.setDate(d.getDate()+ +p.recycle);
      const target=localDate(d);
      if(posts.some(x=>x.id!==p.id&&x.status==="draft"&&x.platform===p.platform&&x.text===p.text&&x.date===target))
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
  const days=+p.recycle||14;
  const d=new Date(localDate()+"T00:00:00");d.setDate(d.getDate()+days);
  const target=localDate(d);
  if(posts.some(x=>x.id!==p.id&&x.status==="draft"&&x.platform===p.platform&&x.text===p.text&&x.date===target))
    return toast("Yehi copy "+target+" ke draft mein pehle se hai, dobara nahi banayi");
  posts.push(Object.assign(clonePost(p),{id:uid(),order:nextOrder(),status:"draft",date:target,server_id:null,workspace_id:null,workspace_name:""}));
  if(!store.set("sm-posts",posts)){posts.pop();return;}
  renderPosts();renderDash();
  toast("Phir chalane wali copy "+target+" ke draft mein hai");}
function bestTime(){const plat=document.getElementById("p-platform").value;
  document.getElementById("p-time").value=BEST[plat]||"19:00";
  if(!document.getElementById("p-date").value){
    // Cycle 10 (290): waqt Pakistan ka hai to aaj/kal bhi Karachi se
    // ginna hai, device ke timezone se nahi
    const parts=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Karachi",
      year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"})
      .formatToParts(new Date()).map(x=>[x.type,x.value]));
    const d=new Date(parts.year+"-"+parts.month+"-"+parts.day+"T00:00:00");
    const bt=BEST[plat]||"19:00";
    if(bt<=parts.hour+":"+parts.minute)d.setDate(d.getDate()+1);
    document.getElementById("p-date").value=localDate(d);}
  toast(plat+" ka acha waqt lag gaya, Pakistan time");}
function updateBulkCount(){
  const el=document.getElementById("bulk-text"),out=document.getElementById("bulk-count");
  if(!el||!out)return;
  const n=el.value.split("\n").map(x=>x.trim()).filter(Boolean).length;
  out.textContent=n?plural(n,"line","lines")+", har line aik post":"";
}
function bulkAdd(){
  const ta=document.getElementById("bulk-text");
  const rawLines=ta.value.split("\n");
  const entries=rawLines.map((raw,i)=>({lineNo:i+1,raw:raw,line:raw.trim()})).filter(e=>e.line);
  if(!entries.length)return toast("Pehle posts likho, har line aik post");
  const snapshot=JSON.parse(JSON.stringify(posts));
  const seen=new Set(posts.map(x=>x.platform+"|"+x.text));
  const skipped=[];const notes=[];let added=0,past=0;
  const today=localDate();
  entries.forEach(e=>{
    const parts=e.line.split("|").map(x=>x.trim());
    let date="",plat=document.getElementById("p-platform").value,text=e.line,platformRaw=null;
    if(/^\d{4}-\d{2}-\d{2}$/.test(parts[0])){
      date=parts[0];
      if(parts.length>=3){platformRaw=parts[1];text=parts.slice(2).join(" | ").trim();}
      else text=(parts[1]||"").trim();
    }
    if(!text){skipped.push({e:e,why:"caption khali hai"});return;}
    if(date&&!validDate(date)){skipped.push({e:e,why:"date sahi nahi hai"});return;}
    if(platformRaw!==null){
      const resolved=resolvePlatform(platformRaw);
      if(!resolved){skipped.push({e:e,why:"platform samajh nahi aya ("+platformRaw+")"});return;}
      plat=resolved;
      if(["linkedin","facebook"].includes(platformRaw.trim().toLowerCase()))
        notes.push("Line "+e.lineNo+": \""+platformRaw+"\" se "+plat+" samjha hai. Page chahiye to \""+plat.replace("Profile","Page")+"\" likho.");
    }
    if(seen.has(plat+"|"+text)){skipped.push({e:e,why:"duplicate hai, yehi caption "+plat+" par pehle se hai"});return;}
    if(charCount(text)>LIMITS[plat]){skipped.push({e:e,why:plat+" ki limit "+LIMITS[plat]+" se "+(charCount(text)-LIMITS[plat])+" zyada hai"});return;}
    if(date&&date<today)past++;
    seen.add(plat+"|"+text);
    posts.push({id:uid(),order:nextOrder(),platform:plat,account:defaultAccountFor(plat),date:date,time:BEST[plat]||"",status:date?"ready":"draft",text:text,media:"",comment:"",recycle:0,workspace_id:null,workspace_name:"",server_id:null});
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
    (past?". Khayal rahe, "+plural(past,"post","posts")+" ki date guzar chuki hai":""));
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
  if(!store.set("sm-posts",posts)){posts.splice(i,0,removed);return;}
  if(editId===id){const stash=preEditDraft;resetEditUI();resetComposerSettings();document.getElementById("p-text").value=stash||"";}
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
  if(calView==="week")calWeekOffset=d===0?0:calWeekOffset+d;
  else calOffset=d===0?0:calOffset+d;
  renderCal();}
async function calDay(ds){
  if(ds<localDate()&&!(await askConfirm(ds+" guzar chuki hai. Is purani date ki post banayen? Ready karne par ye foran due ho jayegi.")))return;
  document.querySelector('[data-s="composer"]').click();
  document.getElementById("p-date").value=ds;
  // Issue 60: pehle se lagi time khud nahi badalti; khali ho tab best time
  if(!document.getElementById("p-time").value)bestTime();
  document.getElementById("p-date").value=ds;renderPreview();
  toast(ds+" ki post likho");}
function openCalPost(id){editPost(id);}
function calVisible(p){
  const wf=(document.getElementById("cal-workspace")||{}).value||"";
  return !wf||(wf==="personal"?!p.workspace_id:String(p.workspace_id)===wf);
}
function calCell(ds,d,extra){
  const dayPosts=posts.filter(p=>p.date===ds&&calVisible(p)).sort((a,b)=>(a.time||"99")<(b.time||"99")?-1:1);
  const today=ds===localDate();
  const statusText=dayPosts.length?dayPosts.map(p=>STATUS_LABEL[p.status]||p.status).join(", "):"koi post nahi";
  return `<div class="day ${today?"today":""}" data-date="${ds}"><button type="button" class="daybtn" aria-label="${ds}, ${plural(dayPosts.length,"post","posts")}, ${esc(statusText)}. Nayi post banao" data-act="calDay" data-ev="click" data-args='["${escArg(ds)}"]'><span class="dnum">${esc(extra||d)}${today?" (aaj)":""}</span>${dayPosts.length?`<span class="chip chip-count">${plural(dayPosts.length,"post","posts")}</span>`:'<span class="addhint">+ post lagao</span>'}</button>${dayPosts.slice(0,calView==="week"?5:3).map(p=>`<button type="button" class="chip" draggable="true" data-post-id="${numId(p.id)}" title="Post kholo, ya drag karke date badlo" aria-label="${esc(p.platform)} post kholo: ${esc(p.text.slice(0,60))}" data-act="openCalPost" data-ev="click" data-args='[${numId(p.id)}]'><b class="cal-plat">${esc(p.platform)}</b>${p.time?" "+esc(p.time):""} ${esc(p.text.slice(0,28))}${p.text.length>28?"…":""}</button>`).join("")}${dayPosts.length>(calView==="week"?5:3)?`<button type="button" class="chip chip-count" data-act="openSection" data-ev="click" data-args='["queue"]'>+${dayPosts.length-(calView==="week"?5:3)} aur, Queue mein dekho</button>`:""}</div>`;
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
    const now=new Date();const monday=new Date(now.getFullYear(),now.getMonth(),now.getDate());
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
  const now=new Date();now.setDate(1);now.setMonth(now.getMonth()+calOffset);
  const y=now.getFullYear(),m=now.getMonth();
  document.getElementById("cal-title").textContent=now.toLocaleString("en",{month:"long",year:"numeric"})+" — khali din par click karo, usi date ki post banegi";
  const first=(new Date(y,m,1).getDay()+6)%7,days=new Date(y,m+1,0).getDate(); /* Cycle 14 (388): mahina bhi Monday se, haftay jaisa */
  let html=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(d=>`<div class="head">${d}</div>`).join("");
  for(let i=0;i<first;i++)html+='<div class="day blank"></div>';
  for(let d=1;d<=days;d++){
    const ds=y+"-"+String(m+1).padStart(2,"0")+"-"+String(d).padStart(2,"0");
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
    chip.addEventListener("click",e=>e.stopPropagation());
  });
  document.querySelectorAll("#cal .day[data-date]").forEach(day=>{
    day.addEventListener("dragover",e=>{if(dragCalId===null)return;e.preventDefault();day.classList.add("dragover");});
    day.addEventListener("dragleave",()=>day.classList.remove("dragover"));
    day.addEventListener("drop",e=>{e.preventDefault();day.classList.remove("dragover");
      const id=dragCalId;dragCalId=null;if(id===null)return;
      const p=posts.find(x=>x.id===id);if(!p)return;
      if(p.date===day.dataset.date)return;
      // Cycle 10 (283): team/posted post calendar drag se chup chaap
      // nahi badalti, approval aur server dono peeche reh jatay thay
      if(p.workspace_id)return toast("Team post ki date Edit se badlo, approval flow se jayegi");
      if(p.status==="posted")return toast("Posted post ki date drag se nahi badalti");
      const old=p.date,oldStatus=p.status;p.date=day.dataset.date;
      if(p.status==="draft"&&day.dataset.date>=localDate())p.status="ready";
      if(!store.set("sm-posts",posts)){p.date=old;p.status=oldStatus;renderCal();return;}
      renderCal();renderPosts();renderDash();
      toast("Post "+day.dataset.date+" par chali gayi",()=>{p.date=old;p.status=oldStatus;
        if(store.set("sm-posts",posts)){renderCal();renderPosts();renderDash();}});});
  });
}
function saveNote(i,el){const prev=el.dataset.prev??notes[i]??"";notes[i]=el.value;
  if(store.set("sm-notes",notes)){el.dataset.prev=el.value;toast("Note save ho gaya");}
  else{notes[i]=prev;el.value=prev;}}
function renderAccounts(){
  const q=((document.getElementById("acc-search")||{}).value||"").trim().toLowerCase();
  const grp=(document.getElementById("acc-group")||{}).value||"";
  const connF=(document.getElementById("acc-conn")||{}).value||"";
  const groups={video:["Instagram","YouTube","TikTok","Snapchat"],text:["LinkedIn Profile","LinkedIn Page","X (Twitter)","Threads","Reddit","Bluesky","Mastodon","Tumblr","Pinterest","Facebook Page","Facebook Group","Google Business Profile"],chat:["WhatsApp Business","Telegram Channel","Discord"]};
  const rows=PLATFORMS.map((p,i)=>({p:p,i:i})).filter(({p,i})=>(!q||p.name.toLowerCase().includes(q)||p.user.toLowerCase().includes(q)||String(notes[i]||"").toLowerCase().includes(q))
    &&(!grp||(groups[grp]||[]).includes(basePlatform(p.name)))
    &&(!connF||(connF==="connected")===isConnectedAccount(basePlatform(p.name),p.user)));
  setCount("acc-count",rows.length+" / "+PLATFORMS.length+" accounts");
  document.getElementById("accounts").innerHTML=rows.length?rows.map(({p,i})=>`
   <div class="item"><div class="main">
     <div class="title">${esc(p.name)} <span class="meta-text">${esc(p.user)}</span></div>
     <input aria-label="${p.name} ka note" placeholder="Note likho, followers waghera" value="${esc(notes[i]||"")}" class="note-input"
       data-act="saveNote" data-ev="change" data-args='[${i},"$this"]' data-act2="rememberPrev" data-ev2="focus" data-args2='["$this"]'>
   </div>
   <div class="acts"><button type="button" class="ghost small" data-edit-account="${i}">Edit</button><a href="${esc(safeUrl(p.url))}" target="_blank" rel="noopener noreferrer">Kholo</a></div></div>`).join(""):
   '<div class="empty"><b>Ye account nahi mila.</b> Search badal kar dekho.</div>';
  renderNavCounts();
}
let connections=[],myRole="",workspaceId=null,teamMembers=[],workspaces=[],auditLog=[];
let loadSeq={connections:0,team:0,queue:0,merge:0}; /* Cycle 12 (338): purana jawab naye ko nahi dabata */
// Cycle 11 (321): record mein code nahi, saaf Roman Urdu likha ata hai
const AUDIT_LABEL={"workspace.created":"Workspace bana","team.invited":"Invite gaya","team.joined":"Team join hui","team.role_changed":"Role badla","team.removed":"Member hata","connection.started":"Connect shuru hua","connection.connected":"Account connect hua","connection.disconnected":"Account disconnect hua","connection.expired":"Token expire hua","connection.reconnect_needed":"Dobara connect chahiye","connection.refreshed":"Token refresh hua","connection.refresh_failed":"Token refresh nahi hua","connection.unverified":"Connection confirm nahi hua","post.approved":"Post approve hui","post.shared":"Share link bana","post.share_approve":"Client ne approve kiya","post.share_changes":"Client ne badalna kaha","post.share_comment":"Client ka comment aya"};
/* Cycle 13 (358): '@handle' aur 'handle' aik hi account hai */
const normHandle=h=>String(h||"").trim().toLowerCase().replace(/^@/,"");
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
  const q=(document.getElementById("conn-search")?.value||"").trim().toLowerCase();
  const f=document.getElementById("conn-filter")?.value||"";
  const rank={connected:0,reconnect_needed:1,pending:2,disconnected:3};
  const rows=allRows
    .filter(r=>(!q||r.platform.toLowerCase().includes(q)||r.handle.toLowerCase().includes(q)||r.label.toLowerCase().includes(q))
      &&(!f||connStatus(r)===f||(f==="disconnected"&&connStatus(r)==="pending")))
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
  const handle=handleInput.trim();
  if(!handle){closeWin();return toast("Handle likho, baghair handle account pehchana nahi jayega");}
  if(handle.length>120){closeWin();return toast("Handle 120 characters ke andar rakho");} /* Cycle 12 (341) */
  const info=PLATFORM_DEFS.find(p=>p.name===name)||{};
  const provider=info.mcp&&info.mcp.includes("BulkPublish")?"bulkpublish":info.mcp&&info.mcp.includes("Upload-Post")?"upload-post":"manual";
  if(btn)btn.disabled=true;
  try{
    if(!backend.token){
      const localUrl=provider==="bulkpublish"?"https://app.bulkpublish.com":provider==="upload-post"?"https://www.upload-post.com":"https://www.facebook.com/groups/";
      if(providerWin&&!providerWin.closed)providerWin.location.href=localUrl;
      else window.open(localUrl,"_blank","noopener");
      if(await askConfirm(name+" "+handle+" wahan connect kar diya? OK dabane se yahan sirf nishaan lagega, asal check backend login ke baad provider se hoga.")){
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
    await beFetch("/api/connections/complete",{method:"POST",body:JSON.stringify({connection_id:start.connection_id,state:start.state,external_account_id:handle})});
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
/* Cycle 14 (385): owner ko neeche karna bhi UI se hota hai */
function renderTeam(){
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
    const d=await beFetch("/api/posts?limit=5000");
    if(seq!==loadSeq.merge)return;
    const wsName=id=>(workspaces.find(w=>w.id===id)||{}).name||"";
    let changed=false;
    const serverTeam=(d.posts||[]).filter(x=>x.workspace_id);
    const serverIds=new Set(serverTeam.map(x=>x.id));
    /* Cycle 13 (355): team post personal ho jaye to wo yahan se
       ghayab ho jati thi. Server par personal hui wahi post local
       copy ko personal bana deti hai, duplicate bhi nahi banti. */
    const serverPersonal=new Map((d.posts||[]).filter(x=>!x.workspace_id).map(x=>[x.id,x]));
    posts.forEach(p=>{
      if(p.workspace_id&&p.server_id&&serverPersonal.has(p.server_id)){
        const x=serverPersonal.get(p.server_id);
        Object.assign(p,{platform:normPlatform(x.platform),account:x.account||"",text:x.text,
          comment:x.comment||"",media:x.media||"",date:x.date||"",time:x.time||"",
          status:x.status,recycle:x.recycle||0,workspace_id:null,workspace_name:""});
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
      <div class="text">${esc(String(q.text||"").slice(0,120))}</div>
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
    try{await beFetch("/api/queue/"+postId+"/retry",{method:"POST",body:"{}"});
      toast("Post dobara publish line mein lag gayi");await loadPublishQueue();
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
async function inviteMember(btn){return withBusy(btn,()=>inviteMemberInner());}
async function inviteMemberInner(){
  const email=document.getElementById("team-email").value.trim();
  const role=document.getElementById("team-role").value;
  if(!email)return toast("Email likho");
  if(!backend.token)return toast("Pehle Library mein backend login karo");
  try{
    if(!workspaceId)await loadTeam();
    const d=await beFetch("/api/workspaces/"+workspaceId+"/invite",{method:"POST",body:JSON.stringify({email:email,role:role})});
    const inviteText="Workspace "+workspaceId+", invite token "+d.invite_token;
    const out=document.getElementById("team-invite-out");
    out.textContent=email+" ko ye bhej do: "+inviteText+" — wo login karke Team section mein daal kar join karega. Token "+String(d.invite_expires_at||"").slice(0,10)+" ko expire ho jayega. Ye yahan 2 minute mein chhup jayega. ";
    const copyBtn=document.createElement("button");copyBtn.type="button";copyBtn.className="ghost small";
    copyBtn.textContent="Invite copy karo";
    copyBtn.onclick=()=>copyText(inviteText,"Invite copy ho gaya");
    out.appendChild(copyBtn);
    setTimeout(()=>{if(out.textContent.includes(d.invite_token))out.textContent="Invite token chhupa diya gaya hai. Dobara chahiye to naya invite bhejo, purana token phir nahi dikhega.";},120000);
    document.getElementById("team-email").value="";
    await loadTeam();toast("Invite tayyar hai, token usay bhej do");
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
    workspaceId=+wsId;try{localStorage.setItem("sm-workspace-id",String(workspaceId))}catch(e){}document.getElementById("team-accept-token").value="";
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
    await loadTeam();toast(isInvite?"Invite cancel ho gaya":"Member hat gaya");
  }catch(e){toast("Nahi hata: "+e.message);}
  finally{if(btn)btn.disabled=false;}
}

function addOutreach(){
  const brandEl=document.getElementById("o-brand");
  const brand=normBrand(brandEl.value);
  if(!brand)return toast("Brand ka naam likho");
  if(brand.length>120||document.getElementById("o-issue").value.trim().length>1000)
    return toast("Brand 120 aur website ka masla 1,000 characters ke andar rakho"); /* Cycle 14 (384) */
  // Cycle 7 (225): duplicate brand add nahi hota. Pehle confirm par
  // add ho jata tha, phir backend sync poora ruk jata tha.
  if(outreach.some(x=>normBrand(x.brand).toLowerCase()===brand.toLowerCase()))
    return toast(brand+" pehle se list mein hai, dobara add nahi kiya");
  const today=localDate();
  outreach.push({id:uid(),brand:brand,from:document.getElementById("o-from").value,
    date:today,status:"sent",statusDate:today,statusDates:{sent:today},
    website_issue:document.getElementById("o-issue").value.trim(),note:"",reply:"",next_action:""});
  if(!store.set("sm-outreach",outreach)){outreach.pop();return;}
  brandEl.value="";document.getElementById("o-issue").value="";renderOutreach();renderDash();brandEl.focus();
  toast(brand+" add ho gaya, DM gaya");
}
function outreachHTML(o){
  const days=daysSince(o.date);
  const due=isDue(o)?(o.status==="sent"?"Follow-up 1 due hai":"Follow-up 2 due hai"):"";
  const badgeCls=o.status==="replied"?"posted":o.status==="closed"?"closed":"ready";
  return `<div class="item"><div class="main">
    <div class="meta"><span>${esc(o.from)} se gaya</span><span>DM: ${esc(o.date)}</span><span>${days===0?"aaj":plural(days,"din pehle","din pehle")}</span>
    <span class="badge ${badgeCls}">${OUT_LABEL[o.status]||esc(o.status)}</span>
    <span>${esc(OUT_LABEL[o.status]||o.status)}: ${esc(o.statusDate||o.date)}</span>
    ${due?`<span class="badge due">${due}</span>`:""}</div>
    <div class="text">${esc(o.brand)}</div>
    ${o.website_issue?`<div class="desc mt2">Website ka masla: ${esc(o.website_issue)}</div>`:""}
    ${o.note?`<div class="desc mt2">Note: ${esc(o.note)}</div>`:""}
    ${o.reply?`<div class="desc mt2">Jawab: ${esc(o.reply)}</div>`:""}
    ${o.next_action?`<div class="desc mt2">Agli karwai: ${esc(o.next_action)}</div>`:""}</div>
  <div class="acts">
    <button type="button" class="plain" data-fkey="out-status-${numId(o.id)}" data-act="cycleOutreach" data-ev="click" data-args='[${numId(o.id)}]'>Status badlo</button>
    <button type="button" class="plain" data-act="editOutreachNote" data-ev="click" data-args='[${numId(o.id)}]'>Note likho</button>
    <button type="button" class="plain" data-fkey="out-del-${numId(o.id)}" data-act="delOutreach" data-ev="click" data-args='[${numId(o.id)}]'>Delete</button></div></div>`;
}
function renderOutreach(){
  const el=document.getElementById("outreach-list");
  const q=((document.getElementById("o-search")||{}).value||"").trim().toLowerCase().replace(/^@/,"");
  const f=(document.getElementById("o-filter")||{}).value||"";
  const sort=(document.getElementById("o-sort")||{}).value||"due";
  let list=[...outreach].filter(o=>(!q||o.brand.toLowerCase().replace(/^@/,"").includes(q)||String(o.from||"").toLowerCase().includes(q))&&(!f||(f==="due"?isDue(o):o.status===f)));
  if(sort==="new")list.sort((a,b)=>b.id-a.id);
  else if(sort==="old")list.sort((a,b)=>a.id-b.id);
  else if(sort==="brand")list.sort((a,b)=>a.brand.localeCompare(b.brand));
  else list.sort((a,b)=>(isDue(b)-isDue(a))||(a.date<b.date?-1:a.date>b.date?1:b.id-a.id));
  setCount("o-count",list.length+" / "+plural(outreach.length,"brand","brands")+" dikh rahe hain");
  el.innerHTML=list.length?list.map(outreachHTML).join(""):
    outreach.length?'<div class="empty"><b>Is search ya filter par kuch nahi mila.</b> Search saaf karo ya filter "Sab status" par kar do.</div>':
    '<div class="empty"><b>Abhi koi brand nahi hai.</b> Upar se pehla brand add karo, jisay aaj DM bheja hai.</div>';
  renderInbox();
}
async function editOutreachNote(id){const o=outreach.find(x=>x.id===id);if(!o)return;
  const issue=await askPrompt(o.brand+" ki website ka asal masla",o.website_issue||"");if(issue===null)return;
  const note=await askPrompt("Note (jo yaad rakhna hai)",o.note||"");if(note===null)return;
  const reply=await askPrompt("Jawab aya to kya kaha",o.reply||"");if(reply===null)return;
  const next=await askPrompt("Agli karwai",o.next_action||"");if(next===null)return;
  const before=JSON.parse(JSON.stringify(o));
  o.website_issue=issue.trim().slice(0,1000);o.note=note.trim().slice(0,1000);
  o.reply=reply.trim().slice(0,1000);o.next_action=next.trim().slice(0,500);
  if(!store.set("sm-outreach",outreach)){Object.assign(o,before);return;}
  renderOutreach();renderDash();toast("Note save ho gaya");}
async function cycleOutreach(id){const o=outreach.find(x=>x.id===id);if(!o)return toast("Ye brand ab nahi mila");
  const before=JSON.parse(JSON.stringify(o));
  const today=localDate();
  let next;
  if(o.status==="closed"){
    if(!(await askConfirm(o.brand+" band hai. Dobara DM bhej kar nayi koshish shuru kar dein? Purani tareekhein history mein rahengi.")))return;
    next="sent";
  }else next=OUT_ORDER[OUT_ORDER.indexOf(o.status)+1];
  o.status=next;o.statusDate=today;
  if(!o.statusDates||typeof o.statusDates!=="object")o.statusDates={sent:o.date};
  if(next==="sent"){o.date=today;o.statusDates.sent=today;}
  else o.statusDates[next]=today;
  if(!store.set("sm-outreach",outreach)){Object.assign(o,before);return;}
  preserveFocus(()=>{renderOutreach();renderDash();});
  toast(o.brand+": "+OUT_LABEL[next]+" ("+today+")");
}
function delOutreach(id){const i=outreach.findIndex(x=>x.id===id);if(i<0)return;
  const removed=outreach[i];outreach.splice(i,1);
  if(!store.set("sm-outreach",outreach)){outreach.splice(i,0,removed);return;}
  preserveFocus(()=>{renderOutreach();renderDash();});
  toast("Brand delete ho gaya",()=>{outreach.splice(Math.min(i,outreach.length),0,removed);
    if(store.set("sm-outreach",outreach)){renderOutreach();renderDash();}});}

// ---- Unified inbox (140): comments/DM aik jagah ----
function addInbox(){
  const msgEl=document.getElementById("in-message");
  const message=msgEl.value.trim();
  if(!message)return toast("Message likho, kya kaha unho ne");
  if(message.length>5000||document.getElementById("in-sender").value.trim().length>120)
    return toast("Message 5,000 aur bhejne walay ka naam 120 characters ke andar rakho"); /* Cycle 14 (384) */
  inbox.unshift({id:uid(),platform:document.getElementById("in-platform").value,
    account:"",sender:document.getElementById("in-sender").value.trim(),
    message:message,reply:"",status:"new",received_at:localDate()});
  if(!store.set("sm-inbox",inbox)){inbox.shift();return;}
  msgEl.value="";document.getElementById("in-sender").value="";
  renderInbox();renderNavCounts();toast("Inbox mein add ho gaya");
}
function renderInbox(){
  const el=document.getElementById("inbox-list");if(!el)return;
  const f=(document.getElementById("in-filter")||{}).value||"";
  const list=inbox.filter(x=>!f||x.status===f);
  const fresh=inbox.filter(x=>x.status==="new").length;
  setCount("in-count",list.length+" / "+plural(inbox.length,"message","messages")
    +(fresh?", "+fresh+" naya hai":""));
  el.innerHTML=list.length?list.map(x=>`<div class="item"><div class="main">
    <div class="meta"><span>${esc(x.platform)}</span>${x.sender?`<span>${esc(x.sender)}</span>`:""}
    <span>${esc(x.received_at)}</span><span class="badge ${x.status==="replied"?"posted":x.status==="closed"?"closed":"ready"}">${INBOX_LABEL[x.status]||esc(x.status)}</span></div>
    <div class="text">${esc(x.message)}</div>
    ${x.reply?`<div class="desc mt2">Mera jawab: ${esc(x.reply)}</div>`:""}</div>
    <div class="acts">
      <button type="button" class="plain" data-act="cycleInbox" data-ev="click" data-args='[${numId(x.id)}]'>Status badlo</button>
      <button type="button" class="plain" data-act="replyInbox" data-ev="click" data-args='[${numId(x.id)}]'>Jawab likho</button>
      <button type="button" class="plain" data-act="delInbox" data-ev="click" data-args='[${numId(x.id)}]'>Delete</button>
    </div></div>`).join("")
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
  const before={reply:x.reply,status:x.status};
  x.reply=reply.trim().slice(0,5000);
  if(x.reply)x.status="replied";
  if(!store.set("sm-inbox",inbox)){x.reply=before.reply;x.status=before.status;return;}
  renderInbox();renderNavCounts();
  if(x.reply)copyText(x.reply,"Jawab save aur copy ho gaya, app mein paste kar do");
  else toast("Jawab saaf ho gaya");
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
  const cut=new Date();cut.setDate(cut.getDate()-(analyticsRange-1));
  const cutStr=localDate(cut);
  return stats.filter(x=>x.date>=cutStr&&x.date<=localDate()); /* Cycle 14 (394) */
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
  const vals=series.map(x=>x.followers),max=Math.max.apply(null,vals),min=Math.min.apply(null,vals);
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
    const accounts=[...new Set(rows.filter(x=>x.platform===def.name).map(x=>x.account||""))];
    (accounts.length?accounts:[""]).forEach(account=>{
      const series=rows.filter(x=>x.platform===def.name&&(x.account||"")===account)
        .slice().sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);
      const latest=series[series.length-1]||null;
      data.push({def:def,account:account,key:def.name+"|"+account,
        series:series,latest:latest,growth:growthOf(series)});
    });
  });
  const withData=data.filter(x=>x.latest);
  const tot=k=>withData.reduce((n,x)=>n+(+x.latest[k]||0),0);
  totEl.innerHTML=`
    <div><div class="n">${fmtNum(tot("followers"))}</div><div class="l">Kul followers, ${withData.length} accounts/platforms par</div></div>
    <div><div class="n">${fmtNum(tot("reach"))}</div><div class="l">Kul reach, aakhri record se${analyticsRange?", pichlay "+analyticsRange+" din ke record":""}</div></div>
    <div><div class="n">${fmtNum(tot("engagement"))}</div><div class="l">Kul engagement, aakhri record se</div></div>
    <div><div class="n">${fmtNum(tot("posts_count"))}</div><div class="l">Posts, aakhri record se</div></div>`;
  cardsEl.innerHTML=data.map(({def,account,key,series,latest,growth})=>{
    const sel=analyticsPlatform===key;
    if(!latest)return `<button type="button" class="an-card" aria-pressed="${sel}" data-act="selectAnalyticsPlatform" data-ev="click" data-args='["${escArg(key)}"]'>
      <span class="pname"><span class="pdot" data-dyn="background:${esc(def.color)}"></span>${esc(def.name)}${account?" — "+esc(account):""}</span>
      <span class="nodata dblock">Abhi koi record nahi. Card dabao, phir neeche pehla number likho.</span></button>`;
    const rate=latest.reach>0?Math.round(latest.engagement/latest.reach*1000)/10:null;
    return `<button type="button" class="an-card" aria-pressed="${sel}" data-act="selectAnalyticsPlatform" data-ev="click" data-args='["${escArg(key)}"]'>
      <span class="pname"><span class="pdot" data-dyn="background:${esc(def.color)}"></span>${esc(def.name)}${account?" — "+esc(account):""}</span>
      <span class="big dblock">${fmtNum(latest.followers)}</span>
      <span class="lbl">followers · ${growthHTML(growth)}</span>
      <span class="mini"><span>Reach <b>${fmtNum(latest.reach)}</b></span><span>Engagement <b>${fmtNum(latest.engagement)}</b>${rate!==null?" ("+rate+"%)":""}</span><span>Posts <b>${fmtNum(latest.posts_count)}</b></span></span>
      ${sparkline(series,def.color)}
      <span class="lbl lbl-block">Aakhri record ${esc(latest.date)}${latest.source&&latest.source!=="manual"?" · "+esc(latest.source):""}</span>
    </button>`;
  }).join("");
  // Tafseel: chuna hua platform, waqt ke saath chart
  const chosen=data.find(x=>x.key===analyticsPlatform);
  if(chosen&&chosen.latest){
    const max=Math.max.apply(null,chosen.series.map(x=>x.followers).concat([1]));
    detEl.innerHTML=`<div class="panel an-detail">
      <div class="title an-title">${esc(chosen.def.name)}${chosen.account?" — "+esc(chosen.account):""} ki tafseel</div>
      <p class="sub an-sub">${fmtNum(chosen.latest.followers)} followers, ${growthHTML(chosen.growth)}. Reach ${fmtNum(chosen.latest.reach)}, engagement ${fmtNum(chosen.latest.engagement)}, posts ${fmtNum(chosen.latest.posts_count)}.</p>
      <div class="chart" role="img" aria-label="${esc(chosen.def.name)} followers chart: ${chosen.series.map(x=>esc(x.date)+" "+fmtNum(x.followers)).join(", ")}">
      ${chosen.series.map(x=>`<div class="col"><span class="v">${fmtNum(x.followers)}</span><i data-dyn="height:${Math.max(3,Math.round(x.followers/max*88))}px;background:${esc(chosen.def.color)}"></i><span class="k">${esc(x.date.slice(5))}</span></div>`).join("")}
      </div></div>`;
  }else if(chosen){
    detEl.innerHTML=`<div class="empty an-detail"><b>${esc(chosen.def.name)} ka abhi koi record nahi.</b> Pehla number likho, card aur chart yahin ban jayenge.
      <div class="emptyact"><button type="button" class="btn" data-act="focusStatForm" data-ev="click" data-args='["${escArg(chosen.def.name)}"]'>Pehla record add karo</button></div></div>`;
  }else detEl.innerHTML="";
  // Muqabla table: followers ke hisaab se
  const sorted=data.slice().sort((a,b)=>(b.latest?b.latest.followers:-1)-(a.latest?a.latest.followers:-1));
  cmpEl.innerHTML=withData.length?`<table class="an-table"><thead><tr>
    <th>Platform</th><th class="num">Followers</th><th class="num">Growth</th><th class="num">Reach</th>
    <th class="num">Engagement</th><th class="num">Engagement %</th><th class="num">Posts</th><th>Aakhri record</th></tr></thead>
    <tbody>${sorted.map(({def,account,key,latest,growth})=>latest?`<tr class="${analyticsPlatform===key?"sel":""}">
      <td><button type="button" class="plain" data-act="selectAnalyticsPlatform" data-ev="click" data-args='["${escArg(key)}"]'>${esc(def.name)}${account?" — "+esc(account):""}</button></td>
      <td class="num">${fmtNum(latest.followers)}</td>
      <td class="num">${growth?(growth.diff>0?`<span class="an-up">+${fmtNum(growth.diff)}</span>`:growth.diff<0?`<span class="an-down">-${fmtNum(Math.abs(growth.diff))}</span>`:"0"):"—"}</td>
      <td class="num">${fmtNum(latest.reach)}</td><td class="num">${fmtNum(latest.engagement)}</td>
      <td class="num">${latest.reach>0?Math.round(latest.engagement/latest.reach*1000)/10+"%":"—"}</td>
      <td class="num">${fmtNum(latest.posts_count)}</td><td>${esc(latest.date)}</td></tr>`:
      `<tr><td><button type="button" class="plain" data-act="selectAnalyticsPlatform" data-ev="click" data-args='["${escArg(key)}"]'>${esc(def.name)}${account?" — "+esc(account):""}</button></td>
      <td class="num muted-cell" colspan="7">koi record nahi</td></tr>`).join("")}</tbody></table>`:
    '<div class="empty"><b>Abhi kisi platform ka number nahi hai.</b> Pehla record add karo, muqabla yahin ban jayega.<div class="emptyact"><button type="button" class="btn" data-act="focusStatForm" data-ev="click" data-args=\'[\"Instagram\"]\'>Pehla record add karo</button></div></div>';
}
function focusStatForm(platform){
  const sel=document.getElementById("a-platform");if(sel)sel.value=platform;
  const f=document.getElementById("a-followers");
  if(f){f.scrollIntoView({behavior:"smooth",block:"center"});f.focus({preventScroll:true});}
}
function exportAnalyticsCSV(){
  const rows=statsInRange().slice().sort((a,b)=>a.date<b.date?-1:1);
  if(!rows.length)return toast("Export ke liye pehle aik record add karo");
  // Cycle 9 (264): account '=...' se shuru ho to spreadsheet formula
  // ban jata tha, csvCell wali rok yahan bhi hai
  const csv=["date,platform,account,followers,reach,engagement,posts,source",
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
  const q=((document.getElementById("a-search")||{}).value||"").trim().toLowerCase();
  const f=(document.getElementById("a-filter")||{}).value||"";
  const sort=(document.getElementById("a-sort")||{}).value||"new";
  const max=Math.max.apply(null,stats.map(x=>+x.followers||0).concat([1]));
  let rows=stats.map((x,idx)=>({s:x,idx:idx})).filter(({s})=>(!f||s.platform===f)&&(!q||s.platform.toLowerCase().includes(q)||String(s.account||"").toLowerCase().includes(q)||String(s.date).includes(q)));
  if(sort==="followers")rows.sort((a,b)=>(+b.s.followers||0)-(+a.s.followers||0));
  else if(sort==="reach")rows.sort((a,b)=>(+b.s.reach||0)-(+a.s.reach||0));
  else rows.reverse();
  setCount("a-count",rows.length+" / "+plural(stats.length,"record","records")+" dikh rahe hain");
  // Cycle 11 (320): pichla record har row par poori list se nahi
  // dhunda jata, aik dafa map banta hai
  const prevByIdx=new Map();
  const byKey=new Map();
  stats.map((x,idx)=>({x,idx})).slice()
    .sort((a,b)=>a.x.date<b.x.date?-1:a.x.date>b.x.date?1:a.idx-b.idx)
    .forEach(({x,idx})=>{
      const k=x.platform+"\n"+(x.account||"");
      prevByIdx.set(idx,byKey.get(k)||null);
      byKey.set(k,x);
    });
  el.innerHTML=rows.length?rows.map(({s,idx})=>{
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
  document.getElementById("a-account").value=s.account||"";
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
  const f=fEl.value.trim(),r=rEl.value.trim(),e=eEl.value.trim(),pc=pEl.value.trim();
  if(!/^\d+$/.test(f))return toast("Followers poora number likho, 0 ya zyada, decimal nahi");
  for(const [v,label] of [[r,"Reach"],[e,"Engagement"],[pc,"Posts"]])
    if(v!==""&&!/^\d+$/.test(v))return toast(label+" poora number likho, 0 ya zyada, decimal nahi");
  const plat=document.getElementById("a-platform").value;
  const today=document.getElementById("a-date").value||localDate();
  if(!validDate(today))return toast("Tareekh sahi likho");
  // Cycle 9 (265): mustaqbil ka record latest ban jata tha, be-had bara
  // number sync par girta tha
  if(today>localDate())return toast("Tareekh mustaqbil ki hai, aaj ya pehle ki likho");
  if(+f>1000000000000||+(r||0)>1000000000000||+(e||0)>1000000000000||+(pc||0)>1000000000)
    return toast("Number bohat bara hai, dobara check karo");
  const account=document.getElementById("a-account").value.trim();
  if(account.length>120)return toast("Account 120 characters ke andar rakho"); /* Cycle 14 (380/384) */
  const snapshot=JSON.parse(JSON.stringify(stats));
  /* Cycle 13 (359): edit mein platform/date/account badal do to
     purana record bhi reh jata tha aur naya bhi ban jata tha.
     Edit wala purana record pehle hat-ta hai, phir naya lagta hai. */
  if(editingStatKey){
    const [ep,ed,ea]=editingStatKey.split("\n");
    const oldIdx=stats.findIndex(x=>x.platform===ep&&x.date===ed&&(x.account||"")===ea);
    if(oldIdx>=0&&(ep!==plat||ed!==today||ea!==account))stats.splice(oldIdx,1);
  }
  const existing=stats.findIndex(x=>x.platform===plat&&x.date===today&&String(x.account||"").replace(/^@+/,"").toLowerCase()===account.replace(/^@+/,"").toLowerCase()); /* Cycle 14 (380) */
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
  el.innerHTML=bio.length?bio.map((b,i)=>`<div class="item"><div class="main">
    <div class="title">${esc(b.name)}</div><div class="desc">${safeUrl(b.url)?`<a href="${esc(safeUrl(b.url))}" target="_blank" rel="noopener noreferrer">${esc(b.url)}</a>`:esc(b.url)}</div></div>
    <div class="acts"><button type="button" class="plain" data-act="copyBioLink" data-ev="click" data-args='[${i}]'>Copy</button>
    <button type="button" class="plain" data-act="delBio" data-ev="click" data-args='[${i}]'>Delete</button></div></div>`).join(""):
    '<div class="empty"><b>Abhi koi link nahi.</b> Portfolio ka link pehle add karo, wahi sab se zyada kaam ata hai.</div>';}
function addBio(){
  const nameEl=document.getElementById("bio-name"),urlEl=document.getElementById("bio-url");
  const name=nameEl.value.trim(),url=urlEl.value.trim();
  if(!name||!url)return toast("Naam aur link dono likho");
  if(name.length>60)return toast("Naam 60 characters se chhota rakho");
  if(url.length>500)return toast("Link 500 characters ke andar rakho"); /* Cycle 14 (384) */
  const clean=safeUrl(url);
  if(!clean)return toast("Link http ya https se shuru hona chahiye");
  const norm=u=>safeUrl(u).toLowerCase().replace(/\/$/,"");
  if(bio.some(b=>norm(b.url)===norm(clean)))return toast("Ye link pehle se list mein hai, dobara nahi add kiya");
  bio.push({name:name,url:clean});
  if(!store.set("sm-bio",bio)){bio.pop();return;}
  nameEl.value="";urlEl.value="";renderBio();renderLibrary();nameEl.focus();
  toast("Link add ho gaya");
}
function delBio(i){const removed=bio[i];if(!removed)return;bio.splice(i,1);
  if(!store.set("sm-bio",bio)){bio.splice(i,0,removed);return;}
  renderBio();renderLibrary();
  toast("Link delete ho gaya",()=>{bio.splice(Math.min(i,bio.length),0,removed);
    if(store.set("sm-bio",bio)){renderBio();renderLibrary();}});}
function copyBioLink(i){const b=bio[i];if(!b)return;
  const u=safeUrl(b.url);if(!u)return toast("Ye link sahi nahi hai, copy nahi kiya");
  copyText(u,"Link copy ho gaya");}
function copyBio(){
  const rows=bio.map(b=>({name:b.name,url:safeUrl(b.url)})).filter(b=>b.url);
  if(!rows.length)return toast("Pehle sahi link add karo");
  copyText(rows.map(b=>b.name+": "+b.url).join("\n"),
    "Poori list copy ho gayi"+(rows.length<bio.length?". "+plural(bio.length-rows.length,"ghalat link","ghalat links")+" chor diye":""));
}
function exportData(){
  const a=document.createElement("a");
  let theme="";try{theme=localStorage.getItem("sm-theme")||""}catch(e){}
  a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,exportedAt:new Date().toISOString(),posts:posts,notes:notes,stats:stats,outreach:outreach,connected:connected,bio:bio,customItems:customItems,mediaLinks:mediaLinks,inbox:inbox,settings:{theme:theme,backendUrl:backend.url||"",backendEmail:backend.email||""}},null,2)],{type:"application/json"}));
  a.download="omnisocial-backup-"+localDate()+".json";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);try{localStorage.setItem("sm-last-backup",localDate())}catch(e){}renderBackupNote();toast("Backup download ho gaya");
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
    const known=["posts","notes","stats","outreach","connected","bio","customItems","mediaLinks","inbox","settings"];
    if(!known.some(k=>k in d))return toast("Is file mein OmniSocial ka data nahi mila, import rok diya");
    const newPosts=sanitizePosts(d.posts),newOutreach=sanitizeOutreach(d.outreach),
      newStats=sanitizeStats(d.stats),newBio=sanitizeBio(d.bio),
      newNotes=sanitizeNotes(d.notes),newConnected=sanitizeConnected(d.connected);
    const newCustom=sanitizeCustom(d.customItems);
    const newMedia=sanitizeMedia(d.mediaLinks);
    const counts="Backup: "+plural(newPosts.length,"post","posts")+", "+plural(newOutreach.length,"brand","brands")+
      ", "+plural(newStats.length,"analytics record","analytics records")+", "+plural(newBio.length,"bio link","bio links")+
      ", "+plural(newCustom.length,"apna set","apnay set")+".\nAbhi yahan: "+
      plural(posts.length,"post","posts")+", "+plural(outreach.length,"brand","brands")+
      ", "+plural(stats.length,"analytics record","analytics records")+", "+plural(bio.length,"bio link","bio links")+
      ", "+plural(customItems.length,"apna set","apnay set")+".";
    const rawCount=(v)=>Array.isArray(v)?v.length:0;
    const dropped=(rawCount(d.posts)-newPosts.length)+(rawCount(d.outreach)-newOutreach.length)
      +(rawCount(d.stats)-newStats.length)+(rawCount(d.bio)-newBio.length);
    if(!(await askConfirm(counts+"."+(dropped?" "+plural(dropped,"record","records")+" kharab ya duplicate honay par skip ho jayenge.":"")+" Jo hisa backup mein hai sirf wahi badlega, baqi data waisa rahega. Pehle Library se export kar lena behtar hai. Import kar dein?")))return;
    const snapshot=snapshotAll();
    // Cycle 10 (292): jo hisa backup mein hai hi nahi, wo yahan ka
    // data nahi urata. Sirf aya hua hisa badalta hai.
    if(Array.isArray(d.posts))posts=newPosts;
    if(Array.isArray(d.outreach))outreach=newOutreach;
    if(Array.isArray(d.stats))stats=newStats;
    if(Array.isArray(d.bio))bio=newBio;
    if(d.notes&&typeof d.notes==="object"&&!Array.isArray(d.notes))notes=newNotes;
    if(d.connected&&typeof d.connected==="object")connected=newConnected;
    if(Array.isArray(d.inbox))inbox=sanitizeInbox(d.inbox);
    if(Array.isArray(d.customItems))customItems=newCustom;
    if(Array.isArray(d.mediaLinks))mediaLinks=newMedia;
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
            &&(u.protocol==="https:"||["localhost","127.0.0.1"].includes(u.hostname)))
            importedUrl=raw.replace(/\/+$/,"");}catch(e){}
        if(importedUrl&&importedUrl!==(backend.url||"").replace(/\/+$/,"")){
          backend.token="";connections=[];myRole="";workspaceId=null;teamMembers=[];workspaces=[];auditLog=[];
          try{localStorage.removeItem("sm-sync-hashes");localStorage.removeItem("sm-backend-host");}catch(e){}
          backend.url=importedUrl;document.getElementById("be-url").value=backend.url;
          beStatus("Backup se backend address aya hai, pehle check karke dobara login karo: "+backend.url);
        }}
      if(typeof d.settings.backendEmail==="string"&&d.settings.backendEmail){backend.email=d.settings.backendEmail.slice(0,254);
        document.getElementById("be-email").value=backend.email;}
      beSave();}
    };
    if(!saveAll()){restoreAll(snapshot);saveAll();renderAll();return;}
    applyImportSettings();
    resetEditUI();resetComposerSettings();document.getElementById("p-text").value="";
    renderAll();toast("Data import ho gaya: "+counts);
  }).catch(()=>toast("Import nahi ho saka, file dobara check karo"));
}
function updateCount(){
  const plat=document.getElementById("p-platform").value,lim=LIMITS[plat]||2200,n=charCount(document.getElementById("p-text").value);
  const el=document.getElementById("p-count");
  const tagCount=(document.getElementById("p-text").value.match(/#[\p{L}\p{N}_]+/gu)||[]).length;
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
  const m=el.value.match(/https?:\/\/[^\s]+/);
  if(!m)return toast("Pehle caption mein link likho, phir UTM lagega");
  const rawLink=m[0].replace(/[).,!?;:'"]+$/,"");
  const source=(await askPrompt("UTM source, maslan instagram")||"").trim();
  if(!source)return;
  const medium=(await askPrompt("UTM medium, maslan social")||"social").trim();
  const campaign=(await askPrompt("UTM campaign, maslan reel-launch")||"").trim();
  const clean=s=>s.toLowerCase().replace(/\s+/g,"-");
  let tagged;
  try{const u=new URL(rawLink);
    // Cycle 10 (293): purana UTM dobara nahi lagta, #hash ke baad
    // query nahi ghusti, jumlay ka full stop link mein nahi jata
    u.searchParams.set("utm_source",clean(source));
    u.searchParams.set("utm_medium",clean(medium));
    if(campaign)u.searchParams.set("utm_campaign",clean(campaign));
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
const pvTags=t=>esc(t).replace(/(#[\p{L}\p{N}_]+)/gu,'<span class="pv-tag">$1</span>');
function pvSpecific(plat,text){
  const first=(text||"").split("\n")[0]||"";
  const map={"YouTube":"<b>Title:</b> "+esc(first.slice(0,100)||"pehli line title banegi")+"<br>Thumbnail 1280x720 rakho, title 100 characters ke andar.",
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
  if(plat==="X (Twitter)"&&document.getElementById("p-variant-x").value.trim())text=document.getElementById("p-variant-x").value.trim();
  if(plat==="LinkedIn Profile"&&document.getElementById("p-variant-li").value.trim())text=document.getElementById("p-variant-li").value.trim();
  const media=document.getElementById("p-media").value.trim();
  const comment=document.getElementById("p-comment").value.trim();
  const date=document.getElementById("p-date").value,time=document.getElementById("p-time").value;
  document.getElementById("pv-who").textContent=plat+" par aisa dikhega";
  const mh=document.getElementById("media-hint");
  if(mh)mh.textContent=MEDIA_SIZES[plat]?plat+" ke liye media size: "+MEDIA_SIZES[plat]+".":"";
  const pvSel=document.getElementById("pv-select");if(pvSel&&pvSel.value!==plat)pvSel.value=plat;
  const visible=sliceChars(text,lim),cut=charParts(text).slice(lim,lim+280).join("");
  const chosenAccount=plat===document.getElementById("p-platform").value
    ? (document.getElementById("p-account").value||info.who) : info.who;
  const initials=chosenAccount.replace(/^@/,"").split(/[\s._-]+/).filter(Boolean).slice(0,2).map(x=>x[0].toUpperCase()).join("")||"OS";
  document.getElementById("pv-body").innerHTML=`<div class="pv-card">
    <div class="pv-profile"><span class="pv-avatar" data-dyn="background:${esc(info.color)};color:${avatarTextColor(info.color)}" aria-hidden="true">${esc(initials)}</span>
      <span><span class="pv-name">${esc(chosenAccount)}</span><br><span class="pv-handle">${esc(plat)}${isConnectedAccount(plat,chosenAccount)?" — connected":""}</span></span>
      <span class="pv-platform">${esc(plat)}</span></div>
    <div>${text?pvTags(visible)+(cut?`<span class="pv-cut" title="Ye hissa limit se zyada hai">${pvTags(cut)}${charCount(text)>lim+280?"…":""}</span>`:""):'<span class="placeholder">Caption likho, preview yahin banta jayega.</span>'}</div>
    ${pvSpecific(plat,text)}
    ${media?(/\.(png|jpe?g|gif|webp|avif)(\?|#|$)/i.test(media)&&safeUrl(media).startsWith("https://")
      ?`<div class="pv-media-box mt3"><button type="button" class="ghost" data-url="${esc(safeUrl(media))}" data-act="loadMediaPreview" data-ev="click" data-args='["$this"]'>Photo preview load karo (bahar ke server se ayegi)</button></div>`
      :`<div class="pv-media-box mt3">Photo / video<br>${esc(media)}</div>`):""}
    ${comment?`<div class="pv-comment"><b>${esc(chosenAccount)}</b> ${pvTags(comment)}</div>`:""}
  </div>`;
  const mediaEl=document.getElementById("pv-media");mediaEl.hidden=true;mediaEl.textContent="";
  document.getElementById("pv-count").innerHTML=charCount(text).toLocaleString("en")+" / "+lim.toLocaleString("en")+" characters"+
    (charCount(text)>lim?' <span class="pv-over">'+(charCount(text)-lim).toLocaleString("en")+' zyada, kata hua hissa laal hai</span>':"");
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
  const content=document.getElementById("custom-content").value.trim();
  if(!name||!content)return toast("Naam aur text dono likho");
  if(name.length>120||content.length>5000)return toast("Naam 120 aur text 5,000 characters ke andar rakho"); /* Cycle 14 (384) */
  if(customItems.some(x=>x.kind===kind&&x.name.toLowerCase()===name.toLowerCase()))
    return toast("Is naam ka set pehle se hai, doosra naam rakho");
  customItems.push({kind:kind,name:name,content:content});
  if(!store.set("sm-custom",customItems)){customItems.pop();return;}
  document.getElementById("custom-name").value="";document.getElementById("custom-content").value="";
  renderCustomItems();renderLibrary();toast("Apna set save ho gaya");}
function delCustomItem(i){const removed=customItems[i];if(!removed)return;
  customItems.splice(i,1);
  if(!store.set("sm-custom",customItems)){customItems.splice(i,0,removed);return;}
  renderCustomItems();renderLibrary();
  toast("Set delete ho gaya",()=>{customItems.splice(Math.min(i,customItems.length),0,removed);
    if(store.set("sm-custom",customItems)){renderCustomItems();renderLibrary();}});}
function renderCustomItems(){
  const tagBox=document.getElementById("tags"),promptBox=document.getElementById("prompts");
  if(!tagBox||!promptBox)return;
  const baseTags=TAGSETS.map(([n,t])=>`<button type="button" class="item clickrow" data-act="copyText" data-ev="click" data-args='["$datasetT","Hashtags copy ho gaye"]' data-t="${esc(t)}"><div class="main"><div class="title">${esc(n)}</div><div class="desc">${esc(t)}</div></div></button>`).join("");
  const basePrompts=PROMPTS.map(([n,t])=>`<button type="button" class="item clickrow" data-act="copyText" data-ev="click" data-args='["$datasetT","Prompt copy ho gaya"]' data-t="${esc(t)}"><div class="main"><div class="title">${esc(n)}</div><div class="desc">${esc(t)}</div></div></button>`).join("");
  const mine=kind=>customItems.map((x,i)=>({x:x,i:i})).filter(({x})=>x.kind===kind).map(({x,i})=>
    `<div class="item clickrow flexrow"><button type="button" class="plain grow-left" data-act="copyText" data-ev="click" data-args='["$datasetT","Copy ho gaya"]' data-t="${esc(x.content)}"><span class="title">${esc(x.name)} (mera)</span><span class="desc dblock">${esc(x.content)}</span></button><button type="button" class="plain" data-act="delCustomItem" data-ev="click" data-args='[${i}]'>Delete</button></div>`).join("");
  tagBox.innerHTML=mine("hashtag")+baseTags;
  promptBox.innerHTML=mine("prompt")+mine("template")+mine("note")+basePrompts; /* Cycle 13 (365) */
  const sug=document.getElementById("tag-suggest");
  if(sug)sug.innerHTML=[...customItems.filter(x=>x.kind==="hashtag").map(x=>[x.name+" (mera)",x.content]),...TAGSETS]
    .map(([n,t])=>`<button type="button" class="chipbtn" data-act="addTagSet" data-ev="click" data-args='["$this"]' data-t="${esc(t)}">${esc(n)}</button>`).join("");
}
function addMediaLink(){
  const name=document.getElementById("media-name").value.trim();
  const url=safeUrl(document.getElementById("media-url").value.trim());
  if(!name||!url)return toast("Naam aur sahi https link dono likho");
  if(name.length>113||url.length>500)return toast("Naam 113 aur link 500 characters ke andar rakho"); /* Cycle 14 (384) */
  if(mediaLinks.some(x=>x.url===url))return toast("Ye link pehle se save hai");
  if(mediaLinks.some(x=>x.name.toLowerCase()===name.toLowerCase()))return toast("Is naam ka media link pehle se hai, doosra naam rakho");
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
  const fromPosts=[...new Set(posts.map(p=>safeUrl(p.media)).filter(Boolean))]
    .filter(u=>!mediaLinks.some(x=>x.url===u)).map(u=>({name:"Post mein istemal hua",url:u,post:true}));
  const rows=[...mediaLinks.map((x,i)=>({...x,i:i})),...fromPosts];
  el.innerHTML=rows.length?rows.map(x=>`<div class="item"><div class="main"><div class="title">${esc(x.name)}</div>
    <div class="desc"><a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.url)}</a></div></div>
    <div class="acts"><button type="button" class="plain" data-act="copyText" data-ev="click" data-args='["${escArg(x.url)}","Media link copy ho gaya"]'>Copy</button>
    ${x.post?"":`<button type="button" class="plain" data-act="delMediaLink" data-ev="click" data-args='[${x.i}]'>Delete</button>`}</div></div>`).join("")
    :'<div class="empty"><b>Abhi koi media link save nahi.</b> Upar se pehla link add karo.</div>';
}
const csvCell=v=>{let t=String(v??"");if(/^[=+\-@\t\r]/.test(t))t="'"+t;
  return /[",\n]/.test(t)?'"'+t.replace(/"/g,'""')+'"':t;};
function downloadText(name,text,type){
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([text],{type:type||"text/csv;charset=utf-8"}));
  a.download=name;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),4000);}
function exportCSV(kind){
  if(kind==="posts"){
    const rows=[["date","time","platform","account","status","text","comment","media","recycle"],
      ...posts.map(p=>[p.date,p.time,p.platform,p.account,p.status,p.text,p.comment,p.media,p.recycle])];
    downloadText("omnisocial-posts-"+localDate()+".csv",rows.map(r=>r.map(csvCell).join(",")).join("\n")+"\n");
    toast(plural(posts.length,"post","posts")+" CSV mein chali gayin");
  }else{
    const rows=[["brand","from_account","date","status","website_issue","note","reply","next_action"],
      ...outreach.map(o=>[o.brand,o.from,o.date,o.status,o.website_issue||"",o.note||"",o.reply||"",o.next_action||""])];
    downloadText("omnisocial-brands-"+localDate()+".csv",rows.map(r=>r.map(csvCell).join(",")).join("\n")+"\n");
    toast(plural(outreach.length,"brand","brands")+" CSV mein chalay gaye");
  }
}
function parseCSV(text){
  text=String(text||"").replace(/^\uFEFF/,""); // Cycle 9 (263): Excel BOM se pehla header kharab hota tha
  const rows=[];let row=[],cell="",quoted=false;
  for(let i=0;i<text.length;i++){const c=text[i];
    if(quoted){if(c==='"'){if(text[i+1]==='"'){cell+='"';i++;}else quoted=false;}else cell+=c;}
    else if(c==='"')quoted=true;
    else if(c===","){row.push(cell);cell="";}
    else if(c==="\n"){row.push(cell);rows.push(row);row=[];cell="";}
    else if(c!=="\r")cell+=c;}
  if(cell||row.length){row.push(cell);rows.push(row);}
  return rows.filter(r=>r.some(c=>String(c).trim()));
}
function importCSV(input,kind){
  const file=input.files[0];input.value="";if(!file)return;
  if(file.size>10485760)return toast("File bohat bari hai, 10 MB se chhoti do");
  file.text().then(t=>{
    const rows=parseCSV(t);
    if(rows.length<2)return toast("CSV mein header ke baad koi line nahi mili");
    const head=rows[0].map(h=>String(h).trim().toLowerCase());
    const get=(r,name)=>{const i=head.indexOf(name);return i>=0?String(r[i]||"").trim():"";};
    let added=0,skipped=0;
    if(kind==="posts"){
      const snap=JSON.parse(JSON.stringify(posts));
      const seenCsv=new Set(posts.map(x=>x.platform+"\n"+x.text+"\n"+(x.date||"")));
      rows.slice(1).forEach(r=>{
        const text=get(r,"text"),plat=resolvePlatform(get(r,"platform"));
        if(!text||!plat){skipped++;return;}
        // Cycle 14 (389): duplicate, mustaqbil ki posted, kharab
        // date/media chup chaap theek nahi hotay, line skip hoti hai
        const csvKey=plat+"\n"+text+"\n"+get(r,"date");
        if(seenCsv.has(csvKey)){skipped++;return;}
        if(get(r,"date")&&!validDate(get(r,"date"))){skipped++;return;}
        if(get(r,"media")&&!safeUrl(get(r,"media"))){skipped++;return;}
        if(get(r,"status")==="posted"&&get(r,"date")&&get(r,"date")>localDate()){skipped++;return;}
        seenCsv.add(csvKey);
        // Cycle 9 (263): purani had (63206/2200) par text chup chaap kat
        // jata tha, platform limit se lambi post bhi ready ban jati thi
        if(charCount(text)>(LIMITS[plat]||70000)||charCount(get(r,"comment"))>5000){skipped++;return;}
        const p={id:uid(),order:nextOrder(),platform:plat,account:(get(r,"account")||defaultAccountFor(plat)).slice(0,120),
          date:validDate(get(r,"date"))?get(r,"date"):"",time:validTime(get(r,"time"))?get(r,"time"):"",
          status:STATUS_LABEL[get(r,"status")]?get(r,"status"):"draft",text:text.slice(0,70000),
          comment:get(r,"comment").slice(0,5000),media:safeUrl(get(r,"media")),
          recycle:[7,14,30].includes(+get(r,"recycle"))?+get(r,"recycle"):0,
          workspace_id:null,workspace_name:"",server_id:null,history:[{at:localDate(),what:"CSV se ayi"}],variants:{}};
        if(p.status==="ready"&&!p.date)p.status="draft";
        posts.push(p);added++;});
      if(!store.set("sm-posts",posts)){posts=snap;return;}
      renderPosts();renderDash();
    }else{
      const snap=JSON.parse(JSON.stringify(outreach));
      rows.slice(1).forEach(r=>{
        const brand=normBrand(get(r,"brand"));
        if(!brand||outreach.some(o=>o.brand.toLowerCase()===brand.toLowerCase())){skipped++;return;}
        if(get(r,"date")&&(!validDate(get(r,"date"))||get(r,"date")>localDate())){skipped++;return;} /* Cycle 14 (389) */
        const date=validDate(get(r,"date"))?get(r,"date"):localDate();
        const status=OUT_ORDER.includes(get(r,"status"))?get(r,"status"):"sent";
        outreach.push({id:uid(),brand:brand,from:get(r,"from_account")||"@pixel_2tech",date:date,
          status:status,statusDate:date,statusDates:{sent:date,[status]:date},
          website_issue:get(r,"website_issue").slice(0,1000),note:get(r,"note").slice(0,1000),
          reply:get(r,"reply").slice(0,1000),next_action:get(r,"next_action").slice(0,500)});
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
  if(!force&&last===localDate())return;
  if(due||expiring){
    new Notification("OmniSocial",{body:(due?due+" follow-up due hain. ":"")+(expiring?expiring+" accounts dobara connect mangtay hain.":"")});
    try{localStorage.setItem("sm-notify-day",localDate())}catch(e){}
  }
}
function renderLibrary(){
  const q=((document.getElementById("lib-search")||{}).value||"").trim().toLowerCase();
  let shown=0;
  document.querySelectorAll("#tags .clickrow, #prompts .clickrow").forEach(el=>{
    const hit=!q||el.textContent.toLowerCase().includes(q);
    el.style.display=hit?"":"none";if(hit)shown++;
  });
  document.querySelectorAll("#bio-list .item").forEach(el=>{
    const hit=!q||el.textContent.toLowerCase().includes(q);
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
try{const saved=localStorage.getItem("sm-composer-draft");if(saved&&!draftEl.value){draftEl.value=saved;}}catch(e){}
function paintDraftState(){
  const el=document.getElementById("draft-state");if(!el)return;
  el.textContent=draftEl.value.trim()?"Draft khud save ho gaya, "+new Date().toLocaleTimeString("en",{hour:"numeric",minute:"2-digit"}):"";
}
draftEl.addEventListener("input",()=>{try{draftEl.value?localStorage.setItem("sm-composer-draft",draftEl.value):localStorage.removeItem("sm-composer-draft")}catch(e){}paintDraftState();renderNavCounts();});
paintDraftState();
document.getElementById("bulk-text").addEventListener("input",updateBulkCount);
updateBulkCount();
function onEnter(id,fn){const el=document.getElementById(id);if(!el)return;
  el.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();fn();}});}
onEnter("o-brand",addOutreach);
onEnter("a-followers",addStat);onEnter("a-reach",addStat);
onEnter("a-engagement",addStat);onEnter("a-posts",addStat);
(function fillAnalyticsPlatforms(){const opts=PLATFORM_DEFS.map(d=>`<option>${esc(d.name)}</option>`).join("");const a=document.getElementById("a-platform");if(a)a.innerHTML=opts;const f=document.getElementById("a-filter");if(f)f.innerHTML='<option value="">Sab platforms</option>'+opts;})();
onEnter("bio-name",addBio);onEnter("bio-url",addBio);
onEnter("be-url",()=>backendAuth("login"));
onEnter("be-email",()=>backendAuth("login"));
onEnter("be-pass",()=>backendAuth("login"));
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
// Issue 48: kaam chaltay hue button band, do click se do request nahi
async function withBusy(btn,fn){
  if(btn){if(btn.disabled)return;btn.disabled=true;btn.setAttribute("aria-busy","true");}
  try{return await fn();}
  finally{if(btn){btn.disabled=false;btn.removeAttribute("aria-busy");}}
}
function beStatus(msg){const el=document.getElementById("be-status");if(el)el.textContent=msg;}
function setSync(state,msg){
  const dot=document.getElementById("sync-dot"),txt=document.getElementById("sync-text");
  if(dot)dot.className="syncdot"+(state==="on"?" on":state==="busy"?" busy":state==="err"?" err":"");
  if(txt)txt.textContent=msg;
}
function syncIdle(){
  if(backend.token&&backend.url)setSync("on","Backend login hai, "+(backend.email||"")+" — Library se sync karo");
  else setSync("","Local mode, data is browser mein hai");
}
function syncDone(what){
  const t=new Date().toLocaleTimeString("en",{hour:"numeric",minute:"2-digit"});
  setSync("on",what+" "+t+" par");
}
function beSave(){store.set("sm-backend",backend);}
function setBackendUrlFromInput(){
  const next=document.getElementById("be-url").value.trim().replace(/\/+$/,"");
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
  if((parsed.protocol!=="https:"&&!["localhost","127.0.0.1"].includes(parsed.hostname))||parsed.username||parsed.password||parsed.search||parsed.hash)throw new Error("Backend address https hona chahiye, baghair password/query ke, warna browser rok dega"); /* Cycle 12 (330) */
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
async function backendAuth(mode,btn){return withBusy(btn,()=>backendAuthInner(mode));}
async function backendAuthInner(mode){
  setBackendUrlFromInput();
  backend.email=document.getElementById("be-email").value.trim();
  const pass=document.getElementById("be-pass").value;
  if(!backend.url||!backend.email||!pass)return toast("Address, email aur password, teeno likho");
  let host="";try{host=new URL(backend.url).host}catch(e){return toast("Backend address sahi nahi, https:// se shuru karo");}
  let confirmed="";try{confirmed=localStorage.getItem("sm-backend-host")||""}catch(e){}
  if(confirmed!==host){
    if(!(await askConfirm("Tumhara email aur password is server ko jayega:\n"+host+"\n\nYe wohi server hai jo tum ne khud lagaya hai? Agar ye address kisi aur ne diya hai to Cancel karo.")))return;
    try{localStorage.setItem("sm-backend-host",host)}catch(e){}
  }
  try{
    const data=await beFetch("/api/auth/"+mode,{method:"POST",body:JSON.stringify({email:backend.email,password:pass})});
    backend.token=data.token;const beSaved=store.set("sm-backend",backend);document.getElementById("be-pass").value="";syncDone("Backend login ho gaya,");
    if(!beSaved)toast("Login ho gaya lekin browser mein save nahi hua, refresh par dobara login karna parega");
    beStatus("Login ho gaya: "+backend.email+" ("+backend.url+")");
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
  syncIdle();renderConnect();renderTeam();
  beStatus("Backend logout ho gaya, local data waisa hi hai");toast("Backend logout ho gaya");}
async function changePassword(btn){
  if(!backend.token)return toast("Pehle backend login karo");
  const cur=await askPrompt("Maujooda password likho","","password");if(cur===null)return;
  const next=await askPrompt("Naya password likho, kam az kam 8 characters","","password");if(next===null)return;
  if(next.length<8)return toast("Naya password kam az kam 8 characters ho");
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
  backend.email=document.getElementById("be-email").value.trim();
  if(!backend.url||!backend.email)return toast("Backend address aur email likho, phir reset token ayega");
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
  if(next.length<8)return toast("Naya password kam az kam 8 characters ho");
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
  try{
    const personalPosts=posts.filter(p=>!p.workspace_id);
    const teamCount=posts.length-personalPosts.length;
    const chunks={
      posts:personalPosts.map(p=>{const row=Object.assign({},p,{sort_order:Math.max(0,Math.round(+p.order||0)),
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
        ...mediaLinks.map((x,i)=>({kind:"note",name:"Media: "+x.name,content:x.url,sort:1000+i}))],
      inbox:inbox.map(x=>({platform:x.platform,account:x.account||"",sender:x.sender||"",
        message:x.message,reply:x.reply||"",status:x.status,received_at:x.received_at||""})),
      accounts:PLATFORMS.map((p,i)=>{const base=basePlatform(p.name);
        return {platform:base,handle:p.user,note:notes[i]||"",connected:isConnectedAccount(base,p.user)};})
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
    const counts={};let skipped=0;
    for(const [key,rows] of Object.entries(chunks)){
      const body=JSON.stringify({[key]:rows});
      const h=await hashOf(body);
      if(hashes[key]===h){counts[key]=rows.length;skipped++;continue;}
      const payload=syncVersion===null?{[key]:rows}:{[key]:rows,base_version:syncVersion};
      const data=await beFetch("/api/sync",{method:"POST",body:JSON.stringify(payload)});
      Object.assign(counts,data.counts||{});
      if(Number.isInteger(data.sync_version))syncVersion=data.sync_version;
      hashes[key]=h;
      saveSyncState();
    }
    syncDone("Server par save ho gaya,");
    beStatus("Server par save ho gaya: "+plural(counts.posts||0,"personal post","personal posts")+", "+plural(counts.outreach||0,"outreach brand","outreach brands")+", "+plural(counts.bio||0,"bio link","bio links")+", "+plural(counts.library||0,"apna set","apnay set")
      +(skipped?". "+skipped+" hisay nahi badlay thay, dobara nahi bheje":"")
      +(teamCount?". "+plural(teamCount,"team post","team posts")+" sync mein nahi gayin, wo pehle se server par approval flow mein hain":"")
      +". Theme server par nahi jati, backup mein jati hai.");
    toast("Data server par chala gaya");
  }catch(e){beStatus("Nahi hua: "+e.message);toast(e.message);}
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
        const j=PLATFORMS.findIndex(x=>basePlatform(x.name)===a.platform&&x.user===a.handle);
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
    notes=newNotes;connected=newConnected;
    if(Array.isArray(d.inbox))inbox=newInbox;
    if(Array.isArray(d.library)){
      const libRows=d.library.filter(x=>x&&typeof x==="object");
      const isMedia=x=>x.kind==="note"&&String(x.name||"").startsWith("Media: ")&&safeUrl(x.content);
      mediaLinks=sanitizeMedia(libRows.filter(isMedia)
        .map(x=>({name:String(x.name).slice(7),url:x.content})));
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
    renderAll();renderAccountSelect();
    syncDone("Server se data aa gaya,");
    beStatus("Server se data aa gaya: "+plural(newPersonal.length,"personal post","personal posts")+", "+plural(newOutreach.length,"outreach brand","outreach brands")
      +(teamPosts.length?". "+plural(teamPosts.length,"team post","team posts")+" mehfooz rahin":"")
      +(skippedNotes?". "+plural(skippedNotes,"note","notes")+" kisi account se match nahi hue, ghalat account par lagane ke bajaye chor diye":""));
    toast("Server wala data lag gaya");
  }catch(e){beStatus("Nahi hua: "+e.message);toast(e.message);}
}
(function initBackend(){
  const u=document.getElementById("be-url"),e=document.getElementById("be-email");
  if(u&&backend.url)u.value=backend.url;
  if(e&&backend.email)e.value=backend.email;
  if(backend.token){beStatus("Backend login save hai: "+(backend.email||"")+" ("+backend.url+")");loadConnections();loadTeam();}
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
  renderBackupNote();renderNavCounts();updateCount();renderPreview();updateBulkCount();
  const active=document.querySelector(".section.active");
  const name=active?active.id.replace("s-",""):"dashboard";
  ({dashboard:renderDash,queue:renderPosts,calendar:renderCal,outreach:renderOutreach,
    accounts:renderAccounts,connect:renderConnect,team:renderTeam,analytics:renderStats,
    library:()=>{renderBio();renderLibrary();renderMediaLinks();renderCustomItems();}}[name]||(()=>{}))();
}
renderAll();
if(location.hash)openSection(location.hash.slice(1));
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
  if(e.key==="?"&&!typing){e.preventDefault();shortcutsDlg.open?shortcutsDlg.close():shortcutsDlg.showModal();return;}
  // Cycle 11 (311): koi dialog khula ho to peeche section nahi badalta
  if(document.querySelector("dialog[open]"))return;
  if(typing||e.metaKey||e.ctrlKey||e.altKey)return;
  try{if(localStorage.getItem("sm-shortcuts-off")==="1")return;}catch(err){}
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
  let done=0,skipped=0;
  let teamSkipped=0;
  const recycleCopies=[];
  ids.forEach(id=>{const p=posts.find(x=>x.id===id);
    if(p.workspace_id){teamSkipped++;return;}
    if(status==="ready"&&!p.date){skipped++;return;}
    if(status==="posted"&&p.date&&p.date>localDate()){skipped++;return;} /* Cycle 13 (352) */
    const wasPosted=p.status==="posted";
    p.status=status;done++;
    if(status==="posted"&&!p.date)p.date=localDate();
    // Cycle 10 (294): bulk posted par bhi history aur recycle copy
    // waisi hi banti hai jaisi aik post par banti hai
    addHistory(p,"Bulk status: "+STATUS_LABEL[status]);
    if(status==="posted"&&p.recycle&&!wasPosted){
      const d=new Date(p.date+"T00:00:00");d.setDate(d.getDate()+ +p.recycle);
      const target=localDate(d);
      if(!posts.some(x=>x.id!==p.id&&x.status==="draft"&&x.platform===p.platform&&x.text===p.text&&x.date===target)
          &&!recycleCopies.some(x=>x.platform===p.platform&&x.text===p.text&&x.date===target))
        recycleCopies.push(Object.assign(clonePost(p),{id:uid(),order:nextOrder()+recycleCopies.length,
          status:"draft",date:target,server_id:null,workspace_id:null,workspace_name:""}));
    }});
  if(!done)return toast(teamSkipped?"Team posts ka status bulk se nahi badalta, approval flow se karo":"In posts ki date nahi lagi, pehle date do phir ready karo");
  posts.push(...recycleCopies);
  if(!store.set("sm-posts",posts)){posts=snap;return;}
  selectedPosts.clear();renderPosts();renderDash();
  toast(plural(done,"post","posts")+" "+STATUS_LABEL[status]+" ho gayin"
    +(skipped?". "+plural(skipped,"post","posts")+" date na honay se reh gayin":"")
    +(teamSkipped?". "+plural(teamSkipped,"team post","team posts")+" nahi badli, un ka status approval se badalta hai":""));}
function bulkCopy(){
  const sel=posts.filter(p=>selectedPosts.has(p.id));
  if(!sel.length)return;
  copyText(sel.map(p=>"--- "+p.platform+(p.date?" "+p.date:"")+" ---\n"+p.text+(p.comment?"\nPehla comment: "+p.comment:"")).join("\n\n"),
    plural(sel.length,"post","posts")+" copy ho gayin");}
function bulkDelete(){
  const ids=new Set([...selectedPosts].filter(id=>posts.some(p=>p.id===id)));
  if(!ids.size)return;
  // Cycle 9 (260): team post sirf yahan se delete hoti thi, server par
  // reh jati thi aur wapis aa jati thi. Bulk mein team post nahi urti.
  const teamIds=new Set([...ids].filter(id=>{const p=posts.find(x=>x.id===id);return p&&p.workspace_id;}));
  const personalIds=new Set([...ids].filter(id=>!teamIds.has(id)));
  if(!personalIds.size)return toast("Team posts bulk se delete nahi hotin, aik aik karke approval flow se karo");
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
    {done:realConnected,title:"Aik account connect karo",sub:localMark?"Nishaan lag gaya hai, ye sirf is browser ka hai. Asal confirm backend login ke baad provider se hoga.":"Aik baar approve karo, phir bar bar login nahi mangay ga. Baghair connect bhi tool chalta hai, publish copy-paste hoga.",btn:"Connect karo",go:"connect"},
    {done:posts.length>0,title:"Pehli post likho",sub:"Caption likho, platform chuno, preview saath saath banta hai.",btn:"Post likho",go:"composer"},
    {done:posts.some(p=>p.status==="ready"||p.status==="posted"),title:"Post schedule karo",sub:"Date aur best time lagao, post ready ho jayegi.",btn:"Queue dekho",go:"queue"}];
  if(dismissed||steps.every(x=>x.done)){box.innerHTML="";return;}
  box.innerHTML=`<div class="onboard"><h2>Shuruaat, teen qadam</h2>
    <p>Ye sirf pehli baar hai. Teeno ho jayen to ye hissa khud ghayab ho jayega.</p>
    <ol>${steps.map(x=>`<li class="${x.done?"done":""}"><div class="step"><b>${esc(x.title)}</b><span>${esc(x.sub)}</span></div>
      ${x.done?'<span class="done-mark">Ho gaya</span>':`<button type="button" class="ghost small" data-act="openSection" data-ev="click" data-args='["${escArg(x.go)}"]'>${esc(x.btn)}</button>`}</li>`).join("")}</ol>
    <div class="row mt4"><button type="button" class="plain" data-act="skipOnboard" data-ev="click">Abhi nahi, skip karo</button></div></div>`;
}
function skipOnboard(){try{localStorage.setItem("sm-onboard-done","1")}catch(e){}renderOnboard();}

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
}
document.getElementById("o-from").innerHTML=PLATFORMS.map(p=>`<option>${esc(p.user)}</option>`).join("");
function addTagSet(el){
  const c=document.getElementById("p-comment");
  const have=new Set(c.value.split(/\s+/).filter(Boolean));
  const add=el.dataset.t.split(/\s+/).filter(t=>!have.has(t));
  if(!add.length)return toast("Ye hashtags pehle se lagay hain");
  c.value=(c.value.trim()?c.value.trim()+" ":"")+add.join(" ");
  c.dispatchEvent(new Event("input"));renderPreview();toast("Hashtags lag gaye");
}
renderPlatformChips();renderAccountSelect();renderComposerWorkspace();
document.getElementById("p-workspace").addEventListener("change",e=>{
  try{e.target.value?localStorage.setItem("sm-composer-workspace",e.target.value):localStorage.removeItem("sm-composer-workspace")}catch(err){}
});

// Bottom nav + Aur sheet (mobile par roz ka kaam angoothay ke paas)
const MORE_SECTIONS=[["outreach","Outreach"],["accounts","Mere accounts"],["connect","Connect karo"],
  ["analytics","Number aur growth"],["team","Meri team"],["library","Save ki hui cheezain"]];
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
   ["analytics","Number aur growth"],["team","Meri team"],["library","Save ki hui cheezain"]]
   .forEach(([s,l])=>items.push({label:l,where:"Section",run:()=>openSection(s)}));
  items.push({label:"Best time lagao",where:"Action",run:()=>{openSection("composer");bestTime();}});
  items.push({label:"Backup export karo",where:"Action",run:()=>exportData()});
  items.push({label:"Theme badlo",where:"Action",run:()=>themeBtn.click()});
  posts.slice().sort((a,b)=>b.id-a.id).forEach(p=>items.push({
    label:p.platform+" — "+p.text.slice(0,60),sub:STATUS_LABEL[p.status]+(p.date?", "+p.date:""),
    where:"Post",run:()=>editPost(p.id)}));
  PLATFORMS.forEach((p,i)=>items.push({label:p.name+" "+p.user,where:"Account",
    run:()=>{openSection("accounts");document.getElementById("acc-search").value=p.name;renderAccounts();}}));
  outreach.forEach(o=>items.push({label:o.brand,sub:OUT_LABEL[o.status]+(isDue(o)?", follow-up due hai":""),
    where:"Brand",run:()=>{openSection("outreach");document.getElementById("o-search").value=o.brand;renderOutreach();}}));
  return items;
}
function renderCmd(){
  const q=cmdInput.value.trim().toLowerCase();
  if(!cmdCache)cmdCache=cmdData();
  cmdItems=cmdCache.filter(x=>!q||(x.label+" "+(x.sub||"")+" "+x.where).toLowerCase().includes(q)).slice(0,30);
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
      +`<span>${esc(p.date||"")}${p.time?" "+esc(p.time):""}</span></div>`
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
  const body=document.getElementById("share-comment").value.trim();
  if(decision==="comment"&&!body){shareSending=false;shareBtns.forEach(b=>b.disabled=false);
    return toast("Pehle comment likho");}
  try{
    const res=await fetch(shareCtx.be+"/api/share/"+encodeURIComponent(shareCtx.token)+"/comment",{
      method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({name:name,body:body,decision:decision})});
    const d=await res.json().catch(()=>({}));
    if(!res.ok)throw new Error(d.error||"Bhej nahi saka");
    document.getElementById("share-comment").value="";
    toast(decision==="approve"?(d.approved_applied===false?"Approve bhej diya, team admin bhi dekhega":"Approve ho gaya, shukriya"):decision==="changes"?"Badalne wali baat bhej di":"Comment bhej diya");
    openShareView();
  }catch(e){toast(e.message);}
  finally{shareSending=false;shareBtns.forEach(b=>b.disabled=false);}
}
renderOnboard();checkNotifications(false);openShareView();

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
const ACTIONS={loadConnections,loadPublishQueue,loadTeam,pickPlatform,acceptInvite,addAccountConnect,addBio,addCustomItem,addInbox,addMediaLink,addOutreach,addPost,addStat,addTagSet,addUtm,backendAuth,backendLogout,backendPull,backendPush,bestTime,bulkAdd,bulkCopy,bulkDelete,bulkStatus,calDay,calMove,cancelEdit,changePassword,changeRole,clearQueueFilters,clearSelect,closeAndCmd,closeAndOpen,closeAndTheme,closeDialog,connectPlatform,copyAllPlatforms,copyBio,copyBioLink,copyPost,copyText,createWorkspace,cycleInbox,cycleOutreach,cycleStatus,debouncedRender,delBio,delCustomItem,delInbox,delMediaLink,delOutreach,delPost,delStat,disconnectPlatform,doCopySelected,dupPost,editOutreachNote,editPost,editPostResult,editStat,enableNotifications,exportAnalyticsCSV,exportCSV,exportData,focusStatForm,forgotPassword,hookHelp,importCSV,importData,inviteMember,loadMediaPreview,movePost,openCalPost,openSection,recyclePost,refreshLiveAnalytics,rememberPrev,removeMember,renderAccounts,renderCal,renderConnect,renderInbox,renderOutreach,renderPosts,renderStats,replyInbox,resetWithToken,retryPublish,saveNote,selectAnalyticsPlatform,sendShareDecision,setAnalyticsRange,setCalView,setQueueFilter,sharePostLink,skipOnboard,switchWorkspace,toggleAllPlatforms,toggleAllTimes,toggleMore,toggleQueueFilter,toggleRecycleOnly,toggleSelect,useTemplate,verifyEmailFlow};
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


/* Basic-missing fixes (2026-12-12): wo cheezain jo honi chahiye theen */
(function(){
  // 1) Cross-post chips: aik caption, kai platforms ki queue
  const crossSel=new Set();
  function renderCross(){
    const box=document.getElementById("cross-chips");if(!box)return;
    const cur=document.getElementById("p-platform").value;
    box.innerHTML=PLATFORM_DEFS.map(p=>{
      const on=crossSel.has(p.name),same=p.name===cur;
      return `<button type="button" class="chipbtn" aria-pressed="${on}" ${same?"disabled":""} data-cross="${esc(p.name)}">${esc(p.name)}${same?" (yehi hai)":""}</button>`;
    }).join("");
    box.querySelectorAll("[data-cross]").forEach(b=>b.addEventListener("click",()=>{
      const n=b.dataset.cross;crossSel.has(n)?crossSel.delete(n):crossSel.add(n);renderCross();
    }));
  }
  window.__crossPost=function(data){
    let made=0,skipped=[];
    crossSel.forEach(name=>{
      if(name===data.platform)return;
      const lim=LIMITS[name]||2200;
      const txt=(data.variants&&name==="X (Twitter)"&&data.variants["X (Twitter)"])||(data.variants&&name==="LinkedIn Profile"&&data.variants["LinkedIn Profile"])||data.text;
      if(charCount(txt)>lim){skipped.push(name);return;}
      if(posts.some(x=>x.text===txt&&x.platform===name&&x.date===data.date))return;
      posts.push(Object.assign(clonePost(data),{id:uid(),order:nextOrder(),platform:name,
        account:defaultAccountFor(name),text:txt,server_id:undefined,workspace_id:null,workspace_name:""}));
      made++;
    });
    crossSel.clear();renderCross();
    return (made?made+" platform par bhi gayi":"")+(skipped.length?(made?", ":"")+skipped.join(", ")+" par caption limit se lamba tha, wahan nahi gayi":"");
  };
  // 2) Account edit/add: handles hardcode thay, naya user apna likh hi nahi sakta tha
  const overrides=store.get("sm-account-overrides",{});
  const customAccounts=store.get("sm-custom-accounts",[]);
  customAccounts.forEach(c=>{if(!PLATFORMS.some(p=>p.name===c.name&&p.user===c.user))PLATFORMS.push(c);});
  Object.entries(overrides).forEach(([i,v])=>{if(PLATFORMS[+i])Object.assign(PLATFORMS[+i],v);});
  document.addEventListener("click",async e=>{
    const eb=e.target.closest("[data-edit-account]");
    if(eb){const i=+eb.dataset.editAccount,p=PLATFORMS[i];if(!p)return;
      const name=await askPrompt("Account ka naam",p.name);if(name===null)return;
      const user=await askPrompt("Handle / username",p.user);if(user===null)return;
      if(!name.trim()||!user.trim())return toast("Naam aur handle dono likho");
      p.name=name.trim().slice(0,80);p.user=user.trim().slice(0,80);
      overrides[i]={name:p.name,user:p.user};store.set("sm-account-overrides",overrides);
      renderAccounts();renderConnect();renderAccountSelect();toast("Account update ho gaya");return;}
    if(e.target.id==="add-account-btn"){
      const plat=await askPrompt("Platform ka naam, maslan Instagram","Instagram");if(plat===null)return;
      const user=await askPrompt("Handle / username, maslan @mera_brand","");if(user===null)return;
      if(!plat.trim()||!user.trim())return toast("Platform aur handle dono likho");
      const def=PLATFORM_DEFS.find(d=>d.name.toLowerCase()===plat.trim().toLowerCase());
      const acc={name:(def?def.name:plat.trim())+" — "+user.trim().replace(/^@/,""),user:user.trim(),url:"https://",color:def?def.color:"#888"};
      PLATFORMS.push(acc);customAccounts.push(acc);store.set("sm-custom-accounts",customAccounts);
      renderAccounts();renderConnect();toast("Account add ho gaya. Connect karo section se connect kar lo");return;}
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
          const pass=await askPrompt("Account delete karne ke liye apna password likho","");if(pass===null)return;
          if(!(await askConfirm("Backend account aur server wala data hamesha ke liye delete ho jayega. Pakka?")))return;
          await beFetch("/api/auth/me",{method:"DELETE",body:JSON.stringify({password:pass})});
          backendLogout();toast("Account delete ho gaya");return;
        }
        if(!workspaceId)return toast("Pehle workspace chuno");
        if(e.target.id==="ws-rename-btn"){
          const name=await askPrompt("Workspace ka naya naam","");if(name===null||!name.trim())return;
          await beFetch("/api/workspaces/"+workspaceId,{method:"PUT",body:JSON.stringify({name:name.trim()})});
          toast("Naam badal gaya");
        }else if(e.target.id==="ws-leave-btn"){
          if(!(await askConfirm("Is team ko chor dein? Dobara invite ke baghair wapis nahi aa sako ge.")))return;
          await beFetch("/api/workspaces/"+workspaceId+"/leave",{method:"POST",body:"{}"});
          toast("Team chor di");
        }else{
          if(!(await askConfirm("Workspace delete ho jayega, team members ka access band ho jayega. Posts personal ho jayengi. Pakka?")))return;
          await beFetch("/api/workspaces/"+workspaceId,{method:"DELETE"});
          toast("Workspace delete ho gaya");
        }
        workspaceId=null;await loadTeam();
      }catch(err){toast(err.message);}
      return;}
    if(e.target.id==="slot-save"){
      const v=document.getElementById("slot-times").value.split(",").map(x=>x.trim()).filter(x=>/^\d{2}:\d{2}$/.test(x));
      if(!v.length)return toast("Waqt is tarah likho: 09:00, 13:00, 19:00");
      store.set("sm-queue-slots",v);renderSlotHint();toast("Queue ke waqt save ho gaye");return;}
    if(e.target.id==="queue-slot-btn"){
      const slots=store.get("sm-queue-slots",["09:00","13:00","19:00"]).slice().sort();
      const now=new Date(),today=localDate(now);
      const taken=new Set(posts.filter(p=>p.date===today).map(p=>p.time));
      let date=today,time=slots.find(t=>t>now.toTimeString().slice(0,5)&&!taken.has(t));
      if(!time){const d=new Date(now);d.setDate(d.getDate()+1);date=localDate(d);
        const taken2=new Set(posts.filter(p=>p.date===date).map(p=>p.time));
        time=slots.find(t=>!taken2.has(t))||slots[0];}
      document.getElementById("p-date").value=date;document.getElementById("p-time").value=time;
      if(document.getElementById("p-status").value==="draft")document.getElementById("p-status").value="ready";
      renderPreview();toast("Queue time lag gaya: "+date+" "+time);return;}
  });
  function renderSlotHint(){
    const slots=store.get("sm-queue-slots",["09:00","13:00","19:00"]);
    const inp=document.getElementById("slot-times");if(inp&&!inp.value)inp.value=slots.join(", ");
    const hint=document.getElementById("slot-hint");if(hint)hint.textContent="Queue waqt: "+slots.join(", ")+" (Library se badlo)";
  }
  // 3) Media upload: sirf link tha, phone se photo chunna hi nahi tha
  const fileEl=document.getElementById("p-media-file");
  if(fileEl)fileEl.addEventListener("change",()=>{
    const f=fileEl.files&&fileEl.files[0];if(!f)return;
    if(f.size>1500000)return toast("File 1.5 MB se bari hai, browser mein save nahi hogi. Drive ka link neeche do");
    const r=new FileReader();
    r.onload=()=>{document.getElementById("p-media").value=r.result;renderPreview();toast("Photo lag gayi: "+f.name);};
    r.readAsDataURL(f);
  });
  // media data URL ko safeUrl rokta tha, is liye addPost check se pehle nahi, preview mein dikhao
  const tz=document.getElementById("p-tz");
  if(tz){tz.value=store.get("sm-tz","Asia/Karachi");tz.addEventListener("change",()=>store.set("sm-tz",tz.value));}
  const platSel=document.getElementById("p-platform");
  if(platSel)platSel.addEventListener("change",renderCross);
  renderCross();renderSlotHint();renderAccounts();
})();
