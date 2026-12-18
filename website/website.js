var themeBtn=document.getElementById("theme-toggle");
function paintTheme(){var light=document.documentElement.dataset.theme==="light";
  themeBtn.textContent=light?"Dark theme":"Light theme";themeBtn.setAttribute("aria-label",light?"Switch to dark theme":"Switch to light theme");
  // Cycle 10 (289): browser chrome bhi theme ke saath badalta hai
  var meta=document.querySelector('meta[name="theme-color"]');
  if(meta){var paper=getComputedStyle(document.documentElement).getPropertyValue("--press-paper").trim();meta.setAttribute("content",paper||(light?"#ffffff":"#141415"));}
  var fav=document.getElementById("favicon");
  if(fav)fav.setAttribute("href",light?"../brand/icon-light.svg":"../brand/icon-dark.svg");
  if(typeof trySelect!=="undefined"&&trySelect)renderTry();}
themeBtn.addEventListener("click",function(){var next=document.documentElement.dataset.theme==="light"?"dark":"light";
  document.documentElement.dataset.theme=next;try{saveOmniTheme(next)}catch(e){}paintTheme();});
paintTheme();
document.documentElement.classList.add("js");

function wireTabs(tabs,onPick){
  tabs.forEach(function(tab,i){
    tab.addEventListener("click",function(){onPick(tab);});
    tab.addEventListener("keydown",function(e){
      var j=null;
      if(e.key==="ArrowRight"||e.key==="ArrowDown")j=(i+1)%tabs.length; /* Cycle 33 (833) */
      else if(e.key==="ArrowLeft"||e.key==="ArrowUp")j=(i-1+tabs.length)%tabs.length;
      else if(e.key==="Home")j=0;
      else if(e.key==="End")j=tabs.length-1;
      if(j!==null){e.preventDefault();tabs[j].focus();onPick(tabs[j]);}
    });
  });
}
var demoTabs=[].slice.call(document.querySelectorAll(".demo-tab[id^='tab-']"));
wireTabs(demoTabs,function(tab){
  demoTabs.forEach(function(t){
    var on=t===tab;
    t.setAttribute("aria-selected",String(on));
    t.tabIndex=on?0:-1;
    document.getElementById(t.getAttribute("aria-controls")).hidden=!on;
  });
});

var PLATFORMS=[{"name": "Instagram", "icon": "instagram", "limit": 2200, "who": "@northline_studio", "handle": "Northline Studio", "color": "#c71f5a"}, {"name": "Facebook Page", "icon": "facebook", "limit": 63206, "who": "@northline_studio", "handle": "Northline Studio", "color": "#1877f2"}, {"name": "Facebook Group", "icon": "facebook", "limit": 63206, "who": "@northline_studio", "handle": "Northline Studio", "color": "#1877f2"}, {"name": "LinkedIn Profile", "icon": "linkedin", "limit": 3000, "who": "@northline_studio", "handle": "Northline Studio", "color": "#0a66c2"}, {"name": "LinkedIn Page", "icon": "linkedin", "limit": 3000, "who": "@northline_studio", "handle": "Northline Studio", "color": "#0a66c2"}, {"name": "YouTube", "icon": "youtube", "limit": 5000, "who": "@northline_studio", "handle": "Northline Studio", "color": "#ff0000"}, {"name": "TikTok", "icon": "tiktok", "limit": 2200, "who": "@northline_studio", "handle": "Northline Studio", "color": "#69c9d0"}, {"name": "X (Twitter)", "icon": "x", "limit": 280, "who": "@northline_studio", "handle": "Northline Studio", "color": "#e7e9ea", "lightColor": "#171717"}, {"name": "Threads", "icon": "threads", "limit": 500, "who": "@northline_studio", "handle": "Northline Studio", "color": "#aaaaaa", "lightColor": "#171717"}, {"name": "Pinterest", "icon": "pinterest", "limit": 500, "who": "@northline_studio", "handle": "Northline Studio", "color": "#e60023"}, {"name": "Snapchat", "icon": "snapchat", "limit": 250, "who": "@northline_studio", "handle": "Northline Studio", "color": "#f7e600"}, {"name": "WhatsApp Business", "icon": "whatsapp", "limit": 4096, "who": "@northline_studio", "handle": "Northline Studio", "color": "#25d366"}, {"name": "Telegram Channel", "icon": "telegram", "limit": 4096, "who": "@northline_studio", "handle": "Northline Studio", "color": "#229ed9"}, {"name": "Discord", "icon": "discord", "limit": 2000, "who": "@northline_studio", "handle": "Northline Studio", "color": "#5865f2"}, {"name": "Reddit", "icon": "reddit", "limit": 40000, "who": "@northline_studio", "handle": "Northline Studio", "color": "#ff4500"}, {"name": "Google Business Profile", "icon": "google", "limit": 1500, "who": "@northline_studio", "handle": "Northline Studio", "color": "#4285f4"}, {"name": "Bluesky", "icon": "bluesky", "limit": 300, "who": "@northline_studio", "handle": "Northline Studio", "color": "#0085ff"}, {"name": "Mastodon", "icon": "mastodon", "limit": 500, "who": "@northline_studio", "handle": "Northline Studio", "color": "#6364ff"}, {"name": "Tumblr", "icon": "tumblr", "limit": 4096, "who": "@northline_studio", "handle": "Northline Studio", "color": "#36465d"}];
var POST_PLATFORMS=PLATFORMS.filter(function(p){return p.name!=="WhatsApp Business";});
var pvPlatform="Instagram";
var tryText=document.getElementById("try-text");
var trySelect=document.getElementById("try-platform");
if(trySelect)trySelect.innerHTML=POST_PLATFORMS.map(function(p){return '<option>'+p.name+'</option>';}).join("");
function escHtml(x){return String(x).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
function avatarTextColor(hex){var mm=/^#([0-9a-f]{6})$/i.exec(String(hex||''));if(!mm)return '#fff';var n=parseInt(mm[1],16),lum=(0.2126*(n>>16&255)+0.7152*(n>>8&255)+0.0722*(n&255))/255;return lum>0.6?'#141415':'#fff';}
function sliceGraphemes(t,n){var seg=window.Intl&&Intl.Segmenter?new Intl.Segmenter("en",{granularity:"grapheme"}):null;var str=String(t||"");if(n<=0)return"";if(!seg)return Array.from(str).slice(0,n).join("");var out="",c=0;for(var part of seg.segment(str)){if(c++>=n)break;out+=part.segment;}return out;} /* Cycle 32 (801) + Cycle 33 (819) */
function graphemeCount(t){var seg=window.Intl&&Intl.Segmenter?new Intl.Segmenter("en",{granularity:"grapheme"}):null;return seg?Array.from(seg.segment(String(t||""))).length:Array.from(String(t||"")).length;} /* Cycle 32 (801) */
/* Cycle 34 (850): bara paste har keystroke par poora nahi gina jata */
function graphemeOver(t,n){var seg=window.Intl&&Intl.Segmenter?new Intl.Segmenter("en",{granularity:"grapheme"}):null;var c=0;if(seg){for(var _p of seg.segment(String(t||""))){if(++c>n)return true;}return false;}return Array.from(String(t||"")).length>n;}
/* Cycle 34 (850): URL/email ke andar wala # aur sirf number wala #123 hashtag nahi hai */
function pvTags(t){return escHtml(t).replace(/(^|[^\p{L}\p{N}_\/:.;#])(#(?=[\p{L}\p{N}_]*[\p{L}_])[\p{L}\p{N}_]+)/gu,'$1<span class="pv-tag">$2</span>');} /* Cycle 35 (856): lookbehind nahi, purana Safari bhi chalta hai */
function renderTry(){
  var info=POST_PLATFORMS.find(function(p){return p.name===pvPlatform;})||POST_PLATFORMS[0];
  var lim=info.limit,text=tryText.value;
  var guidance={
    "X (Twitter)":"X weights links, emoji and some characters differently.",
    "Facebook Group":"Publish manually in the group after preparing your post.",
    "Reddit":"Copy the draft and post it on Reddit yourself.",
    "YouTube":"This count applies to a description, not the video title.",
    "Mastodon":"Check your server’s limit before you post."
  };
  document.getElementById("try-limit-note").textContent=guidance[info.name]||"";
  var media=document.getElementById("try-media").value.trim();
  var comment=/[^\s\p{M}\u00AD\u180E\u200C\u200D\u2800\u3164\uFE0E\uFE0F\uFFA0\u206A-\u206F\uFFF0-\uFFF8\u{E0000}-\u{E007F}]/u.test(document.getElementById("try-comment").value)?document.getElementById("try-comment").value:""; /* Cycle 32 (801) */
  // Cycle 11 (304): emoji aik character gina jata hai, tool ki tarah
  var seg=window.Intl&&Intl.Segmenter?new Intl.Segmenter("en",{granularity:"grapheme"}):null;
  /* Cycle 30 (764): preview limit+280 tak hi segment karta hai,
     ginati 70,001 par ruk jati hai, bara paste page nahi rokta */
  var parts=[]; /* Cycle 33 (819): lazy, lamba grapheme aadha nahi */
  if(seg){for(var _p of seg.segment(text)){if(parts.length>=lim+280)break;parts.push(_p.segment);}}
  else parts=Array.from(text).slice(0,lim+280);
  var visible=parts.slice(0,lim).join(""),cut=parts.slice(lim,lim+280).join("");
  var total=0,overCap=false;
  if(seg){for(var _s of seg.segment(text)){total++;if(total>70000){overCap=true;break;}}}
  else{total=Array.from(text).length;overCap=total>70000;}
  var isX=info.name==="X (Twitter)",overflowShortened=total>lim+280,plainShortened=false,countStatus="";
  if(isX){
    // Match the app's NFC text and the shared parser's UTF-16 endpoint.
    // Do not imply link length, emoji weight, or overflow if the parser is absent.
    if(overCap||text.length>1120000||!globalThis.OmniXText){
      visible=parts.join("");cut="";plainShortened=visible.length<text.length;
      countStatus=overCap||text.length>1120000
        ?"Caption exceeds the draft size limit. Shorten it to check the X character count."
        :"X character count unavailable. You can still open your draft in OmniSocial.";
    }else{
      var normalized=text.normalize(),parsed=globalThis.OmniXText.parseTweet(normalized);
      total=parsed.weightedLength;
      var end=total<=lim?normalized.length:parsed.validRangeEnd+1;
      visible=normalized.slice(0,end);
      var overflow=normalized.slice(end);
      cut=sliceGraphemes(overflow,280);
      overflowShortened=overflow.length>cut.length;
    }
  }
  var initials=info.who.replace(/^@/,"").split(/[\s._-]+/).filter(Boolean).slice(0,2).map(function(x){return sliceGraphemes(x,1).toUpperCase();}) /* Cycle 32 (813) */.join("")||"OS";
  var isLight=document.documentElement.dataset.theme==="light";
  var badgeColor=(isLight&&info.lightColor)?info.lightColor:info.color;
  var iconSvg=info.icon?'<svg class="pf-icon pf-icon-sm pf-c-'+escHtml(info.icon)+'" width="14" height="14" aria-hidden="true" focusable="false"><use href="platform-icons.svg#'+escHtml(info.icon)+'"/></svg>':"";
  document.getElementById("try-card").innerHTML=
    '<div class="pv-profile"><span class="pv-avatar" data-dyn="background:'+escHtml(badgeColor)+';color:'+avatarTextColor(badgeColor)+'" aria-hidden="true">'+escHtml(initials)+'</span>'+
    '<span><span class="pv-name">'+escHtml(info.who)+'</span><br><span class="pv-handle">'+escHtml(info.handle)+'</span></span>'+
    '<span class="pv-platform">'+iconSvg+escHtml(info.name)+'</span></div>'+
    '<div class="txt">'+(text?pvTags(visible)+(plainShortened?"…":"")+(cut?'<span class="pv-cut" title="Past the limit">'+pvTags(cut)+(overflowShortened?"…":"")+'</span>':""):'<span class="muted">Type something above and it shows up here.</span>')+'</div>'+
    (media?'<div class="pv-media-box">Photo / video<br>'+escHtml(sliceGraphemes(media,300))+(graphemeOver(media,300)?"…":"") /* Cycle 34 (850) */ /* Cycle 32 (801) */+'</div>':"")+
    (comment?'<div class="pv-comment"><b>'+escHtml(info.handle)+'</b> '+pvTags(sliceGraphemes(comment,500))+(graphemeOver(comment,500)?"…":"") /* Cycle 34 (850) */ /* Cycle 32 (801) */+'</div>':"");
  document.getElementById("try-count").innerHTML=countStatus||((overCap?"over 70,000":total.toLocaleString("en"))+" / "+lim.toLocaleString("en")+(isX?" weighted characters":" characters")+
    (total>lim?' <span class="over">'+(overCap?"far":(total-lim).toLocaleString("en"))+" over the limit, struck through in red</span>":""));
  var meter=document.getElementById("try-meter"),fill=document.getElementById("try-meter-fill");
  if(meter&&fill){
    var pct=overCap?100:Math.min(100,Math.round((total/Math.max(1,lim))*100));
    meter.setAttribute("aria-valuenow",String(pct));
    meter.classList.toggle("is-warn",!overCap&&pct>=85&&total<=lim);
    meter.classList.toggle("is-over",overCap||total>lim);
    fill.setAttribute("data-dyn","width:"+pct+"%");
    if(typeof DYN_ALLOWED_PROPS!=="undefined"&&DYN_ALLOWED_PROPS)applyDynEl(fill);
  }
  document.querySelectorAll("[data-try-platform]").forEach(function(btn){
    btn.setAttribute("aria-pressed",String(btn.dataset.tryPlatform===info.name));
  });
}
if(trySelect){
  // The directory links only carry a public platform name. Draft content stays in this tab.
  var requestedPlatform=new URLSearchParams(location.search).get("preview");
  if(POST_PLATFORMS.some(function(p){return p.name===requestedPlatform;})){
    trySelect.value=requestedPlatform;
    pvPlatform=requestedPlatform;
  }
  var stripPicks=[].slice.call(document.querySelectorAll("[data-pick-platform]"));
  function syncStrip(){
    stripPicks.forEach(function(btn){
      btn.setAttribute("aria-pressed",String(btn.dataset.pickPlatform===pvPlatform));
    });
  }
  function selectTryPlatform(target, focusEditor){
    if(!POST_PLATFORMS.some(function(p){return p.name===target;}))return false;
    trySelect.value=target;
    pvPlatform=target;
    renderTry();
    syncStrip();
    if(focusEditor){
      trySelect.focus({preventScroll:true});
      trySelect.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"center"});
    }
    return true;
  }
  stripPicks.forEach(function(btn){
    btn.addEventListener("click",function(){selectTryPlatform(btn.dataset.pickPlatform,true);});
  });
  document.querySelectorAll("[data-try-platform]").forEach(function(btn){
    btn.addEventListener("click",function(){selectTryPlatform(btn.dataset.tryPlatform,false);});
  });
  // The 3D spotlight's feed preview is the same editor, not a new draft.
  // Keep the native URL for modified clicks, context menus and app links.
  var stageLink=document.getElementById("studio-3d-cta");
  if(stageLink)stageLink.addEventListener("click",function(event){
    if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    var target=new URL(stageLink.href),home=new URL("./",location.href);
    if(target.origin!==home.origin||target.pathname!==home.pathname||target.hash!=="#try-form")return;
    if(selectTryPlatform(target.searchParams.get("preview"),true))event.preventDefault();
  });
  trySelect.addEventListener("change",function(){pvPlatform=trySelect.value;renderTry();syncStrip();});
  // Browser history may restore the form after initialization.
  window.addEventListener("pageshow",function(){
    requestAnimationFrame(function(){pvPlatform=trySelect.value;renderTry();syncStrip();});
  });
["try-text","try-media","try-comment"].forEach(function(id){document.getElementById(id).addEventListener("input",renderTry);});
  renderTry();
  syncStrip();
}

var billTabs=[].slice.call(document.querySelectorAll(".bill-tab"));
billTabs.forEach(function(tab,bi){
  /* Cycle 33 (833): price walay button bhi arrow/Home/End se chaltay hain */
  tab.addEventListener("keydown",function(e){
    var j=null;
    if(e.key==="ArrowRight"||e.key==="ArrowDown")j=(bi+1)%billTabs.length;
    else if(e.key==="ArrowLeft"||e.key==="ArrowUp")j=(bi-1+billTabs.length)%billTabs.length;
    else if(e.key==="Home")j=0;
    else if(e.key==="End")j=billTabs.length-1;
    if(j!==null){e.preventDefault();billTabs[j].focus();billTabs[j].click();}
  });
  tab.addEventListener("click",function(){
    var period=tab.dataset.bill;
    billTabs.forEach(function(t){t.setAttribute("aria-pressed",String(t===tab));});
    document.getElementById("bill-head").textContent=period==="year"?"Cost per year":"Cost per month";
    document.querySelectorAll(".compare .num").forEach(function(cell){
      cell.textContent=period==="year"?cell.dataset.year:cell.dataset.month;
    });
  });
});

var faqItems=[].slice.call(document.querySelectorAll(".faq details"));
faqItems.forEach(function(item){
  item.addEventListener("toggle",function(){
    if(item.open)faqItems.forEach(function(other){if(other!==item)other.open=false;});
  });
});

if("IntersectionObserver" in window&&!window.matchMedia("(prefers-reduced-motion: reduce)").matches){
  var io=new IntersectionObserver(function(entries){
    entries.forEach(function(en){if(en.isIntersecting){en.target.classList.add("in");io.unobserve(en.target);}});
  },{threshold:0.08});
  document.querySelectorAll(".reveal").forEach(function(el){io.observe(el);});
}else{
  document.querySelectorAll(".reveal").forEach(function(el){el.classList.add("in");});
}

// Demo asal jaisa: status click se badalta hai
var CYCLE=[["Draft","draft"],["Review","review"],["Ready","ready"],["Posted","posted"]]; /* Cycle 12 (345): Review ka apna rang hai, Draft wala nahi */
document.querySelectorAll("[data-cycle]").forEach(function(btn){
  btn.addEventListener("click",function(){
    var i=CYCLE.findIndex(function(x){return x[0]===btn.textContent.trim();});
    var next=CYCLE[(i+1)%CYCLE.length];
    btn.textContent=next[0];
    btn.className="tag tagbtn "+next[1];
    btn.setAttribute("aria-label","Change status, currently "+next[0]);
  });
});
document.querySelectorAll("[data-follow]").forEach(function(btn){
  btn.addEventListener("click",function(){
    // Cycle 12 (345): ghalti se dab jaye to dobara dabane se wapis
    // due ho jata hai, demo atka nahi rehta
    if(btn.dataset.done){delete btn.dataset.done;btn.textContent="Follow-up due";
      btn.className="tag tagbtn due";btn.setAttribute("aria-pressed","false"); /* Cycle 38 (925) */
      btn.setAttribute("aria-label","Mark follow-up sent");refreshDueCount();return;}
    btn.dataset.done="1";btn.textContent="Follow-up sent";
    btn.className="tag tagbtn posted";btn.setAttribute("aria-pressed","true"); /* Cycle 38 (925) */
    btn.setAttribute("aria-label","Follow-up sent, click to undo");refreshDueCount();
  });
});
function refreshDueCount(){
  var open=document.querySelectorAll('#panel-outreach [data-follow][aria-pressed="false"]').length;
  var summary=open===1?"1 follow-up due":open+" follow-ups due";
  document.querySelector("[data-outreach-due]").textContent=summary;
  document.querySelector("[data-week-due]").textContent=document.querySelectorAll("[data-cycle]").length+" posts, "+summary;
}
document.querySelector("[data-show-reminders]")?.addEventListener("click",function(){
  var outreach=document.getElementById("tab-outreach");
  outreach.click();
  outreach.focus();
});
// Cycle 37 (915) and Cycle 39 (955): both tabs describe the same seven days.
// Use one local date snapshot so even a midnight boundary keeps them aligned.
(function(){
  var calendar=document.querySelector(".calmini");
  if(!calendar)return;
  var start=new Date();
  var entries=Array.from(document.querySelectorAll("#panel-queue [data-when-offset]"));
  var days=Array.from(calendar.querySelectorAll("[data-day]"));
  days.forEach(function(day,index){
    var offset=index-1;
    var date=new Date(start);
    date.setDate(start.getDate()+offset);
    var weekday=date.toLocaleDateString("en",{weekday:"long"});
    var dateText39=date.toLocaleDateString("en",{day:"numeric",month:"long"});
    var relative=offset===-1?"yesterday":offset===0?"today":offset===1?"tomorrow":weekday.slice(0,3);
    day.dataset.day=weekday;
    day.dataset.offset=String(offset);
    day.classList.toggle("today",offset===0);
    var heading=document.createElement("b");
    heading.textContent=weekday.slice(0,3)+(offset===0?", today":"");
    day.replaceChildren(heading);
    entries.filter(function(post){return Number(post.dataset.whenOffset)===offset;}).forEach(function(post){
      post.textContent=relative+" "+post.dataset.whenTime;
      var line=document.createElement("span");
      line.textContent=post.dataset.channel+" "+post.dataset.whenTime;
      day.append(line);
    });
    if(day.childElementCount===1)day.append("No post");
    day.addEventListener("click",function(){
      days.forEach(function(other){
        other.classList.toggle("picked",other===day);
        other.setAttribute("aria-pressed",String(other===day));
      });
      document.getElementById("cal-note").textContent=
        weekday+", "+dateText39+(offset<=1?" ("+relative+")":"")+". Choose a day in the app’s calendar to start a draft.";
    });
  });
})();
/* Dynamic rang data-dyn se lagta hai, inline style nahi (CSP sakht hai) */
var DYN_ALLOWED_PROPS={"width":1,"height":1,"min-width":1,"max-width":1,"background":1,"background-color":1,"color":1,"border-color":1,"opacity":1,"grid-template-columns":1};
var DYN_BAD_VAL=/url\s*\(|expression\s*\(|@import|javascript:|\\|\/\*|[{}]/i;
function applyDynEl(el){var raw=el&&el.dataset?el.dataset.dyn:"";if(!raw)return;el.removeAttribute("data-dyn");String(raw).split(";").forEach(function(d){var i=d.indexOf(":");if(i<=0)return;var p=d.slice(0,i).trim().toLowerCase(),v=d.slice(i+1).trim();if(!v||DYN_BAD_VAL.test(v))return;if(DYN_ALLOWED_PROPS[p]||/^--[a-z0-9-]+$/.test(p))el.style.setProperty(p,v);});}
function applyDyn(root){root.querySelectorAll("[data-dyn]").forEach(applyDynEl);}
applyDyn(document);
new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType===1){if(n.dataset&&n.dataset.dyn)applyDynEl(n);applyDyn(n);}}))).observe(document.body,{childList:true,subtree:true}); /* Cycle 35 (865): har keystroke par poora document scan nahi hota */


// Cycle 21 (570): caption URL/query mein nahi jata (server log aur
// browser history mein reh jata tha). Wahi browser ki session
// storage se tool tak jata hai, server ko kuch nahi bheja jata.
document.getElementById("try-form")?.addEventListener("submit",function(e){
  e.preventDefault();
  // Cycle 22 (592): lamba comment/media link chup chaap kat kar
  // tool nahi jata, yahin saaf rukta hai
  var seg2=window.Intl&&Intl.Segmenter?new Intl.Segmenter("en",{granularity:"grapheme"}):null;
  var gcount=function(t){return seg2?Array.from(seg2.segment(t)).length:Array.from(t).length;};
  // Cycle 25 (659): first comment limit is the platform's own,
  // same as the tool. X is 280, Facebook allows more.
  var info2=POST_PLATFORMS.find(function(p){return p.name===trySelect.value;});
  if(!info2){
    document.getElementById("try-count").textContent="Select a posting platform. Use the separate WhatsApp link for messages.";trySelect.focus();return;
  }
  var commentLim=Math.min(5000,info2.limit);
  // Cycle 29 (737): 70,000 se lamba caption tool mein chup chaap
  // kat jata tha, yahin saaf rukta hai.
  if(tryText.value.length>1120000||gcount(tryText.value)>70000){
    document.getElementById("try-count").textContent="Caption is over 70,000 characters. Shorten it before opening the tool.";
    return;
  }
  /* Cycle 36 (876): bohat bara comment poora segment nahi hota,
     raw lambai pehle hi rok deti hai, page freeze nahi hota */
  var commentRaw=document.getElementById("try-comment").value;
  if(commentRaw.length>commentLim*16||gcount(commentRaw)>commentLim){
    document.getElementById("try-count").textContent="First comment is over "+commentLim.toLocaleString("en")+" characters for "+info2.name+". Shorten it before opening the tool.";
    return;
  }
  if(document.getElementById("try-media").value.trim().length>500){
    document.getElementById("try-count").textContent="Media link is over 500 characters. Use a shorter link before opening the tool.";
    return;
  }
  // Cycle 26 (677): a media link that is not a real http/https
  // link used to vanish silently in the tool. Say so here.
  var mediaVal=document.getElementById("try-media").value.trim();
  var md40=/^\[[^\]]*\]\(([^\s)]+)\)$/.exec(mediaVal)||/^<([^\s>]+)>$/.exec(mediaVal)||/^["']([^\s"']+)["']$/.exec(mediaVal);
  if(md40)mediaVal=md40[1]; /* Cycle 40 (974): markdown/angle paste se asal link */
  if(mediaVal){
    var mediaOk=false;
    var mediaBare=mediaVal.indexOf("//")===0?"https:"+mediaVal /* Cycle 39 (942) */
      :(! /^[A-Za-z][A-Za-z0-9+.-]*:(?!\d+(?:[/?#]|$))/.test(mediaVal)
      &&/^(?:[A-Za-z0-9-]+\.)+(?:[A-Za-z]{2,}|xn--[A-Za-z0-9-]{2,})(?::\d+)?(?:[/?#].*)?$/.test(mediaVal)
      ?"https://"+mediaVal:mediaVal); /* Cycle 38 (923) */
    try{var mu=new URL(mediaBare);
      mediaOk=(mu.protocol==="http:"||mu.protocol==="https:")&&!mu.username&&!mu.password&&mediaVal.indexOf("\\")<0&&mu.href.length<=500; /* Cycle 28 (725): asal href ki lambai */
    }catch(err){mediaOk=false;}
    if(!mediaOk){
      document.getElementById("try-count").textContent="That media link does not look like a web link. Paste the full https:// address, or clear the box.";
      return;
    }
  }
  var hasVisible=function(s){return /[^\s\p{M}\u00AD\u180E\u200C\u200D\u2800\u3164\uFE0E\uFE0F\uFFA0\u206A-\u206F\uFFF0-\uFFF8\u{E0000}-\u{E007F}]/u.test(String(s||""));}; /* Cycle 30 (753) */
  /* Cycle 36 (877): control/bidi harf caption/comment mein tool
     tak ja kar sync gira deta tha, yahin saaf rukta hai */
  var hasBadChars=function(s){return /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u061C\u200B\u200E\u200F\u202A-\u202E\u2060\u2066-\u2069\u206A-\u206F\uFEFF\uFFF0-\uFFF8\u{E0000}-\u{E007F}]/u.test(String(s||""));};
  if(hasBadChars(tryText.value)||hasBadChars(commentRaw)){
    document.getElementById("try-count").textContent="The caption or first comment has hidden control characters that social platforms reject. Paste it as plain text and try again.";
    return;
  }
  /* Cycle 31 (791): media ya comment akela tool nahi kholta, caption
     lazmi hai; na-dikhne wala comment bhi yahin rukta hai */
  if(!hasVisible(tryText.value)){
    document.getElementById("try-count").textContent="Write a caption with visible text first, then open it in the tool. A media link or first comment on its own is not a post.";
    tryText.focus();
    return;
  }
  var commentVal=document.getElementById("try-comment").value; /* Cycle 32 (801) */
  if(commentVal&&!hasVisible(commentVal)){
    document.getElementById("try-count").textContent="Write the first comment with visible text, or clear it before opening the tool.";
    document.getElementById("try-comment").focus();
    return;
  }
  try{
    sessionStorage.setItem("sm-try-caption",JSON.stringify({
      platform:info2.name,text:tryText.value,
      media:mediaVal?mu.href:"", /* Cycle 38 (923): www wala link asal https shakl mein jata hai */
      comment:commentVal})); /* Cycle 32 (801) */
  }catch(err){
    document.getElementById("try-count").textContent="This browser would not save the caption for the tool. Copy it and paste it there instead.";
    return;
  }
  location.href="../index.html#composer";
});

// Cycle 26 (688): the website registers the same service worker
// as the tool, so a first visit here also works offline later.
if("serviceWorker" in navigator&&location.protocol.indexOf("http")===0){
  navigator.serviceWorker.register("../sw.js").catch(function(){});
}

// A progressive product tour. The real Calendar is also the no-script fallback.
(function(){
  var submit=document.querySelector("#try-form button[type=submit]");
  if(submit)submit.disabled=false;

  var picker=document.querySelector(".tour-picker");
  if(picker){
    var controls=Array.from(picker.querySelectorAll("button"));
    // Mobile crops are optional proof assets, not a reason to lose the route.
    // If one is missing during rollout or offline, keep the existing desktop shot.
    document.querySelectorAll(".home-intro .tour-responsive").forEach(function(picture){
      var img=picture.querySelector("img"),source=picture.querySelector("source");
      function useDesktopProof(){
        // Failed picture requests can report an empty currentSrc, and a
        // missing image can finish before this deferred script runs.
        if(source.isConnected&&(!source.media||matchMedia(source.media).matches)&&img.complete&&!img.naturalWidth){
          source.remove();
        }
      }
      img.addEventListener("error",useDesktopProof);
      useDesktopProof();
    });
    wireTabs(controls,function(selected){
      if(selected.getAttribute("aria-pressed")==="true")return;
      picker.closest(".tour").dataset.previewChanged="true";
      controls.forEach(function(button){
        button.setAttribute("aria-pressed",String(button===selected));
        document.getElementById(button.getAttribute("aria-controls")).hidden=button!==selected;
      });
    });
    picker.hidden=false;
  }

  // Native modal handles Escape and focus containment. Offer only when supported.
  var dialog=document.createElement("dialog");
  if(!dialog.showModal)return;
  dialog.className="product-closeup";
  dialog.setAttribute("aria-labelledby","closeup-title");
  var title=document.createElement("p");
  title.id="closeup-title";
  var close=document.createElement("button");
  close.type="button";
  close.className="quiet";
  close.textContent="Close";
  var head=document.createElement("div");
  head.append(title,close);
  var body=document.createElement("div");
  body.className="closeup-body";
  body.tabIndex=0;
  dialog.append(head,body);
  document.body.append(dialog);
  close.addEventListener("click",function(){dialog.close();});
  dialog.addEventListener("close",function(){body.replaceChildren();});

  document.querySelectorAll("main figure").forEach(function(figure){
    var image=figure.querySelector("img"),caption=figure.querySelector("figcaption");
    if(!image||!caption)return;
    var zoom=document.createElement("button");
    zoom.type="button";
    zoom.className="zoom-shot";
    zoom.setAttribute("aria-haspopup","dialog");
    zoom.setAttribute("aria-label","Enlarge: "+image.alt);
    zoom.textContent="Enlarge";
    zoom.addEventListener("click",function(){
      title.textContent=image.alt;
      var larger=new Image();
      larger.alt=image.alt;
      larger.src=image.currentSrc||image.src;
      larger.addEventListener("error",function(){body.textContent="The screenshot could not load. Close this view and reload the page.";});
      body.replaceChildren(larger);
      dialog.showModal();
      body.scrollTo(0,0);
    });
    caption.append(zoom);
  });
})();

// Dismiss both navigation disclosures on Escape, outside interaction or resize.
(function(){
  var menus=Array.from(document.querySelectorAll(".editorial-header details"));
  function closeExcept(target){
    menus.forEach(function(menu){
      if(menu.open&&!menu.contains(target))menu.open=false;
    });
  }
  document.addEventListener("click",function(event){closeExcept(event.target);});
  document.addEventListener("focusin",function(event){closeExcept(event.target);});
  document.addEventListener("keydown",function(event){
    if(event.key!=="Escape")return;
    var active=menus.find(function(menu){return menu.open;});
    if(!active)return;
    active.open=false;
    active.querySelector("summary").focus();
  });
  window.matchMedia("(max-width: 980px)").addEventListener("change",function(){closeExcept(null);});
})();

// The public directory is readable without JS. Enhance its real rows rather
// than keeping another collection of limits or delivery claims in the client.
(function(){
  var finder=document.getElementById("platform-finder");
  if(!finder)return;
  var search=document.getElementById("find-platform");
  var delivery=document.getElementById("delivery-filter");
  var summary=document.getElementById("destination-count");
  var clear=document.getElementById("reset-platforms");
  var empty=document.getElementById("no-destinations");
  var groups=Array.from(document.querySelectorAll("#platform-results section"));
  var rows=Array.from(document.querySelectorAll("#platform-results .platform-row"));
  var allowed=new Set(POST_PLATFORMS.map(function(p){return p.name;}));
  var aliases=new Map([["ig","instagram"],["fb","facebook"],["yt","youtube"],["wa","whatsapp"],["gmb","google business profile"],["gbp","google business profile"],["devto","dev.to"]]);
  rows.forEach(function(row){
    var name=row.querySelector("[data-platform]").textContent.trim();
    // Messaging is a separate workflow. Never offer a WhatsApp feed preview.
    if(row.dataset.route==="messaging"||!allowed.has(name))return;
    var link=document.createElement("a");
    link.href="./?preview="+encodeURIComponent(name)+"#try-form";
    link.className="platform-action";
    link.textContent=name==="YouTube"?"Preview description":"Preview caption";
    link.setAttribute("aria-label",link.textContent+" for "+name);
    row.append(link);
  });
  function update(){
    var query=search.value.toLowerCase().trim().replace(/\s+/g," ");
    query=aliases.get(query)||query;
    var count=0;
    rows.forEach(function(row){
      var name=row.querySelector("[data-platform]").textContent.trim();
      var mode=delivery.value;
      // Local drafting is available for every feed preview, not just the
      // destinations where we recommend manual handoff over provider delivery.
      var deliveryMatch=!mode||(mode==="local"?allowed.has(name):row.dataset.route===mode);
      row.hidden=!name.toLowerCase().includes(query)||!deliveryMatch;
      if(!row.hidden)count++;
    });
    groups.forEach(function(group){group.hidden=!group.querySelector(".platform-row:not([hidden])");});
    empty.hidden=count>0;
    clear.hidden=!search.value&&!delivery.value;
    summary.textContent=count?count+" of "+rows.length+" destinations":"No matches";
  }
  function filterFromTop(){
    // Filtering far down a sticky desktop list should not land in the footer.
    var rail=finder.parentElement;
    if(getComputedStyle(rail).position==="sticky"&&rail.parentElement.getBoundingClientRect().top<0){
      rail.parentElement.scrollIntoView({behavior:"instant",block:"start"});
    }
    update();
  }
  search.addEventListener("input",filterFromTop);
  delivery.addEventListener("change",filterFromTop);
  clear.addEventListener("click",function(){
    search.value="";
    delivery.value="";
    filterFromTop();
    search.focus();
  });
  window.addEventListener("pageshow",function(){requestAnimationFrame(update);});
  update();
  finder.hidden=false;
})();

// Marginal channel rates in USD. Annual rates are per year, including the final tier.
// https://support.buffer.com/articles/buffer-pricing-and-features-6pJrOPuzIt
function setupPlanEstimator(controls) {
  const channels = controls.querySelector("#channels");
  const [monthly, yearly, less, more] = controls.querySelectorAll("button");
  const cards = document.querySelectorAll(".plan-grid article");
  const usd = new Intl.NumberFormat("en-US", {style:"currency", currency:"USD", minimumFractionDigits:0});
  const expenses = document.querySelector(".expenses");
  const fees = [...expenses.querySelectorAll("input")];
  const summary = expenses.querySelector("output");
  expenses.hidden=false;
  if(document.querySelector('meta[name="omni-hosted"]')?.content==="test"){
    const link=document.createElement("a");
    link.href="../index.html#team";
    link.textContent="Primary owners can open test billing in Team";
    link.addEventListener("click",()=>{try{sessionStorage.setItem("omni-test-billing","open");}catch{}});
    document.getElementById("pricing-connected").after(link);
  }
  function estimateFees(count) {
    if(!channels.value || !channels.validity.valid || !Number.isFinite(count) || count < 1){
      summary.textContent="Enter 1 to 9,999 whole channels.";
      return;
    }
    if (fees.some(field=>!field.validity.valid)) {
      summary.textContent="Use positive amounts or zero, with up to two decimal places.";
      return;
    }
    const missing=fees.filter(field=>!field.value).length;
    const extra=fees.reduce((sum,field)=>sum+Number(field.value),0);
    const total=plan=>usd.format(extra+channelPrice(plan,annual?"year":"month",count)/(annual?12:1));
    summary.textContent=(missing?"Subtotal excluding "+missing+" unknown "+(missing===1?"cost":"costs"):"Estimated total")+
      " per month · Essentials "+total("essentials")+" · Team "+total("team")+
      (annual?" · Annual plan averaged over 12 months.":"");
  }
  expenses.addEventListener("input",()=>estimateFees(channels.valueAsNumber));
  let annual = false;
  function update(count) {
    count = Math.min(Number(channels.max), Math.max(1, Math.floor(count) || 1));
    channels.value = count;
    less.disabled = count === 1;
    more.disabled = count === Number(channels.max);
    monthly.setAttribute("aria-pressed", String(!annual));
    yearly.setAttribute("aria-pressed", String(annual));
    estimateFees(count);
    const label = count + (count === 1 ? " channel" : " channels");
    const totals = ["Essentials","Team"].map((name, i) => {
      const total=channelPrice(name.toLowerCase(),annual?"year":"month",count);
      const card = cards[i+1];
      card.querySelector("strong").textContent = usd.format(annual ? total/12 : total);
      card.querySelector(".billing").textContent = label + " · " + usd.format(total) + (annual ? " yearly" : " monthly");
      return name + " " + usd.format(total);
    });
    document.getElementById("estimate").textContent = "USD for " + label + (annual ? " per year. " : " per month. ") + totals.join(", ") + ". One channel per social account. Volume rates apply after 10 channels.";
  }
  monthly.onclick = () => { annual = false; update(channels.value); };
  yearly.onclick = () => { annual = true; update(channels.value); };
  less.onclick = () => update(channels.valueAsNumber - 1);
  more.onclick = () => update(channels.valueAsNumber + 1);
  channels.oninput = () => {
    if (channels.validity.valid && channels.value) update(channels.value);
    else estimateFees(channels.valueAsNumber);
  };
  channels.onchange = () => update(channels.value);
  update(channels.value);
  controls.hidden = false;
}
const planControls = document.querySelector(".plan-controls");
if (planControls) setupPlanEstimator(planControls);

function setupClientExample(example) {
  const steps = [
    ["1 of 4 · Draft", "The caption is ready for the client. Ask for feedback before setting a date.", "Request sample review", "Draft", "draft"],
    ["2 of 4 · In review", "The client can review the caption and request edits. For this example, approve the Friday launch.", "Approve sample draft", "In review", "review"],
    ["3 of 4 · Ready for Friday", "Approval does not publish the post. For manual handoff, copy it to Instagram and confirm it is live before marking it posted.", "Simulate manual posting", "Ready for Friday", "ready"],
    ["4 of 4 · Follow-up", "The studio recorded a manual post. Log the brand message separately in Outreach to see the first follow-up three days later.", "Restart example", "Follow-up due", "posted"]
  ];
  const next=example.querySelector(".sample-post .btn");
  const back=example.querySelector(".sample-post .ghost");
  const pill=example.querySelector("#sample-status-pill");
  const items=[...example.querySelectorAll("ol li")];
  let index=0;
  function render(){
    const [title,copy,action,pillLabel,pillState]=steps[index];
    example.querySelector("h3").textContent=title;
    example.querySelector("[aria-live] p").textContent=copy;
    if(pill){pill.textContent=pillLabel;pill.dataset.state=pillState;}
    items.forEach((item,i)=>{
      if(i===index)item.setAttribute("aria-current","step");
      else item.removeAttribute("aria-current");
      if(i<index)item.dataset.stepState="done";
      else delete item.dataset.stepState;
    });
    next.textContent=action;
    if(index===0 && document.activeElement===back)next.focus();
    back.hidden=index===0;
  }
  items.forEach((item,i)=>{
    item.tabIndex=0;
    item.setAttribute("role","button");
    item.addEventListener("click",()=>{index=i;render();});
    item.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();index=i;render();}});
  });
  next.onclick=()=>{index=(index+1)%steps.length;render();};
  back.onclick=()=>{index=Math.max(0,index-1);render();};
  render();
  example.hidden=false;
}
const example=document.getElementById("client-example");
if(example)setupClientExample(example);

// Keep every answer readable when scripting is unavailable.
(function () {
  const finder = document.getElementById("faq-finder");
  if (!finder) return;
  const input = document.getElementById("faq-search");
  const status = document.getElementById("faq-status");
  const answers = Array.from(document.querySelectorAll("#faq-answers details"));
  function filterAnswers() {
    const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
    let count = 0;
    for (const answer of answers) {
      const content = answer.textContent.toLowerCase();
      answer.hidden = !words.every(word => content.includes(word));
      if (!answer.hidden) count++;
    }
    status.textContent = !words.length ? "" : count ? count + (count === 1 ? " answer" : " answers") :
      "No matches. Try a shorter phrase or clear your search.";
  }
  input.addEventListener("input", filterAnswers);
  finder.hidden = false;
  filterAnswers();
})();

// Anchor links work normally. Scroll only changes chapter context and proof feedback.
(function(){
  var story=document.querySelector(".workflow-story");
  if(!story||!window.IntersectionObserver)return;
  var links=Array.from(story.querySelectorAll(".workflow-index a"));
  var chapters=Array.from(story.querySelectorAll(".workflow-chapter"));
  function mark(id){
    links.forEach(function(link){
      if(link.hash==="#"+id)link.setAttribute("aria-current","step");
      else link.removeAttribute("aria-current");
    });
  }
  links.forEach(function(link){link.addEventListener("click",function(){mark(link.hash.slice(1));});});
  var current;
  function watchChapters(){
    if(current)current.disconnect();
    var height=window.innerHeight;
    current=new IntersectionObserver(function(entries){
      var visible=entries.filter(function(entry){return entry.isIntersecting;});
      if(visible.length)mark(visible[visible.length-1].target.id);
    },{rootMargin:"-"+Math.round(height*.25)+"px 0px -"+Math.round(height*.55)+"px 0px"});
    chapters.forEach(function(chapter){current.observe(chapter);});
  }
  watchChapters();
  window.addEventListener("resize",watchChapters,{passive:true});
  if(!matchMedia("(prefers-reduced-motion: no-preference)").matches)return;
  var arrivals=new IntersectionObserver(function(entries){
    entries.forEach(function(entry){
      if(!entry.isIntersecting)return;
      entry.target.setAttribute("data-arrived","");
      arrivals.unobserve(entry.target);
    });
  },{threshold:.15});
  story.querySelectorAll(".workflow-proof").forEach(function(proof){arrivals.observe(proof);});
})();
