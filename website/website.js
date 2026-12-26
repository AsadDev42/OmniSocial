var themeBtn=document.getElementById("theme-toggle");
function paintTheme(){var light=document.documentElement.dataset.theme==="light";
  themeBtn.setAttribute("aria-label",light?"Switch to dark theme":"Switch to light theme");
  // Cycle 10 (289): browser chrome bhi theme ke saath badalta hai
  var meta=document.querySelector('meta[name="theme-color"]');
  if(meta)meta.setAttribute("content",light?"#f4f2fb":"#100d1c");}
themeBtn.addEventListener("click",function(){var next=document.documentElement.dataset.theme==="light"?"dark":"light";
  document.documentElement.dataset.theme=next;if(window.saveOmniTheme)saveOmniTheme(next);paintTheme();});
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

var PLATFORMS=[{"name": "Instagram", "limit": 2200, "who": "@northline.studio", "handle": "Northline Studio", "color": "#e1306c"}, {"name": "Facebook Page", "limit": 63206, "who": "Northline Studio", "handle": "Northline Studio", "color": "#1877f2"}, {"name": "Facebook Group", "limit": 63206, "who": "Group name", "handle": "Northline Studio", "color": "#1877f2"}, {"name": "LinkedIn Profile", "limit": 3000, "who": "Adil Rehman", "handle": "Adil Rehman", "color": "#0a66c2"}, {"name": "LinkedIn Page", "limit": 3000, "who": "Northline Studio", "handle": "Northline Studio", "color": "#0a66c2"}, {"name": "YouTube", "limit": 5000, "who": "@northlinestudio", "handle": "Northline Studio", "color": "#ff0000"}, {"name": "TikTok", "limit": 2200, "who": "@northlinestudio", "handle": "Northline Studio", "color": "#69c9d0"}, {"name": "X (Twitter)", "limit": 280, "who": "@northlinestudio", "handle": "Northline Studio", "color": "#e7e9ea"}, {"name": "Threads", "limit": 500, "who": "@northlinestudio", "handle": "Northline Studio", "color": "#aaaaaa"}, {"name": "Pinterest", "limit": 500, "who": "Northline Studio", "handle": "Northline Studio", "color": "#e60023"}, {"name": "Snapchat", "limit": 250, "who": "northlinestudio", "handle": "Northline Studio", "color": "#f7e600"}, {"name": "WhatsApp Business", "limit": 4096, "who": "Northline Studio", "handle": "Northline Studio", "color": "#25d366"}, {"name": "Telegram Channel", "limit": 4096, "who": "@northlinestudio", "handle": "Northline Studio", "color": "#229ed9"}, {"name": "Discord", "limit": 2000, "who": "Northline Studio", "handle": "Northline Studio", "color": "#5865f2"}, {"name": "Reddit", "limit": 40000, "who": "u/northlinestudio", "handle": "Northline Studio", "color": "#ff4500"}, {"name": "Google Business Profile", "limit": 1500, "who": "Northline Studio", "handle": "Northline Studio", "color": "#4285f4"}, {"name": "Bluesky", "limit": 300, "who": "@northlinestudio.bsky.social", "handle": "Northline Studio", "color": "#0085ff"}, {"name": "Mastodon", "limit": 500, "who": "@northlinestudio@mastodon.social", "handle": "Northline Studio", "color": "#6364ff"}, {"name": "Tumblr", "limit": 4096, "who": "northlinestudio", "handle": "Northline Studio", "color": "#36465d"}];
var pvPlatform="Instagram";
var tryText=document.getElementById("try-text");
var trySelect=document.getElementById("try-platform");
/* This script runs on every page of the website. The post editor is only on the home page. */
if(trySelect)trySelect.innerHTML=PLATFORMS.map(function(p){return '<option>'+p.name+'</option>';}).join("");
function escHtml(x){return String(x).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
function avatarTextColor(hex){var mm=/^#([0-9a-f]{6})$/i.exec(String(hex||''));if(!mm)return '#fff';var n=parseInt(mm[1],16),lum=(0.2126*(n>>16&255)+0.7152*(n>>8&255)+0.0722*(n&255))/255;return lum>0.6?'#141415':'#fff';}
function sliceGraphemes(t,n){var seg=window.Intl&&Intl.Segmenter?new Intl.Segmenter("en",{granularity:"grapheme"}):null;var str=String(t||"");if(n<=0)return"";if(!seg)return Array.from(str).slice(0,n).join("");var out="",c=0;for(var part of seg.segment(str)){if(c++>=n)break;out+=part.segment;}return out;} /* Cycle 32 (801) + Cycle 33 (819) */
function graphemeCount(t){var seg=window.Intl&&Intl.Segmenter?new Intl.Segmenter("en",{granularity:"grapheme"}):null;return seg?Array.from(seg.segment(String(t||""))).length:Array.from(String(t||"")).length;} /* Cycle 32 (801) */
/* Cycle 34 (850): bara paste har keystroke par poora nahi gina jata */
function graphemeOver(t,n){var seg=window.Intl&&Intl.Segmenter?new Intl.Segmenter("en",{granularity:"grapheme"}):null;var c=0;if(seg){for(var _p of seg.segment(String(t||""))){if(++c>n)return true;}return false;}return Array.from(String(t||"")).length>n;}
/* Cycle 34 (850): URL/email ke andar wala # aur sirf number wala #123 hashtag nahi hai */
function pvTags(t){return escHtml(t).replace(/(^|[^\p{L}\p{N}_\/:.;#])(#(?=[\p{L}\p{N}_]*[\p{L}_])[\p{L}\p{N}_]+)/gu,'$1<span class="pv-tag">$2</span>');} /* Cycle 35 (856): lookbehind nahi, purana Safari bhi chalta hai */
function renderTry(){
  var info=PLATFORMS.find(function(p){return p.name===pvPlatform;})||PLATFORMS[0];
  var lim=info.limit,text=tryText.value;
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
  var initials=info.who.replace(/^@/,"").split(/[\s._-]+/).filter(Boolean).slice(0,2).map(function(x){return sliceGraphemes(x,1).toUpperCase();}) /* Cycle 32 (813) */.join("")||"OS";
  document.getElementById("try-card").innerHTML=
    '<div class="pv-profile"><span class="pv-avatar" data-dyn="background:'+escHtml(info.color)+';color:'+avatarTextColor(info.color)+'" aria-hidden="true">'+escHtml(initials)+'</span>'+
    '<span><span class="pv-name">'+escHtml(info.who)+'</span><br><span class="pv-handle">'+escHtml(info.handle)+'</span></span>'+
    '<span class="pv-platform">'+escHtml(info.name)+'</span></div>'+
    '<div class="txt">'+(text?pvTags(visible)+(cut?'<span class="pv-cut" title="Past the limit">'+pvTags(cut)+(total>lim+280?"…":"")+'</span>':""):'<span class="muted">Type something above and it shows up here.</span>')+'</div>'+
    (media?'<div class="pv-media-box">Photo / video<br>'+escHtml(sliceGraphemes(media,300))+(graphemeOver(media,300)?"…":"") /* Cycle 34 (850) */ /* Cycle 32 (801) */+'</div>':"")+
    (comment?'<div class="pv-comment"><b>'+escHtml(info.handle)+'</b> '+pvTags(sliceGraphemes(comment,500))+(graphemeOver(comment,500)?"…":"") /* Cycle 34 (850) */ /* Cycle 32 (801) */+'</div>':"");
  document.getElementById("try-count").innerHTML=(overCap?"over 70,000":total.toLocaleString("en"))+" / "+lim.toLocaleString("en")+" characters"+
    (total>lim?' <span class="over">'+(overCap?"far":(total-lim).toLocaleString("en"))+" over the limit, struck through in red</span>":"");
}
if(trySelect){
  trySelect.addEventListener("change",function(){pvPlatform=trySelect.value;renderTry();});
  ["try-text","try-media","try-comment"].forEach(function(id){document.getElementById(id).addEventListener("input",renderTry);});
  renderTry();
}

/* Platforms page: search by name or words, and by how a post gets there */
(function(){
  var box=document.getElementById("platform-finder");if(!box)return;
  var q=document.getElementById("find-platform"),how=document.getElementById("delivery-filter"),
    count=document.getElementById("destination-count"),reset=document.getElementById("reset-platforms"),
    rows=[].slice.call(document.querySelectorAll("#platform-results .platform-row"));
  function paint(){
    var words=q.value.trim().toLowerCase().split(/\s+/).filter(Boolean),route=how.value,n=0;
    rows.forEach(function(row){
      var text=row.textContent.toLowerCase(),name=row.querySelector("h3").textContent.toLowerCase();
      var hit=words.every(function(w){return name.indexOf(w)>=0;})
        &&(!route||(route==="local"?row.hasAttribute("data-preview"):row.dataset.route===route));
      row.hidden=!hit;if(hit)n++;
    });
    document.querySelectorAll("#platform-results section").forEach(function(sec){sec.hidden=!sec.querySelector(".platform-row:not([hidden])");});
    count.textContent=n===rows.length?rows.length+" platforms":n?n+" of "+rows.length+" platforms":"No platform found";
    reset.hidden=!words.length&&!route;
    var none=document.getElementById("no-destinations");if(none)none.hidden=n>0;
  }
  q.addEventListener("input",paint);how.addEventListener("change",paint);
  reset.addEventListener("click",function(){q.value="";how.value="";paint();q.focus();});
  box.hidden=false;paint();
})();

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

// Sticky nav scrollspy: jis section mein ho, wahi link saaf nazar aye
var navLinks=[].slice.call(document.querySelectorAll('.nav nav a[href^="#"]'));
if("IntersectionObserver" in window){
  var spy=new IntersectionObserver(function(entries){
    entries.forEach(function(en){
      if(en.isIntersecting)navLinks.forEach(function(a){
        a.classList.toggle("active",a.getAttribute("href")==="#"+en.target.id);});
    });
  },{rootMargin:"-30% 0px -60% 0px"});
  navLinks.forEach(function(a){var el=document.querySelector(a.getAttribute("href"));if(el)spy.observe(el);});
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
function countDue(){var n=document.querySelectorAll("[data-follow]:not([data-done])").length;
  document.querySelectorAll("[data-due-count]").forEach(function(el){el.textContent=n+(n===1?" follow-up due":" follow-ups due");});}
document.querySelectorAll("[data-follow]").forEach(function(btn){
  btn.addEventListener("click",function(){
    // Cycle 12 (345): ghalti se dab jaye to dobara dabane se wapis
    // due ho jata hai, demo atka nahi rehta
    if(btn.dataset.done){delete btn.dataset.done;btn.textContent="Follow-up due";
      btn.className="tag tagbtn due";btn.setAttribute("aria-pressed","false"); /* Cycle 38 (925) */
      btn.setAttribute("aria-label","Mark follow-up sent");countDue();return;}
    btn.dataset.done="1";btn.textContent="Follow-up sent";
    btn.className="tag tagbtn posted";btn.setAttribute("aria-pressed","true"); /* Cycle 38 (925) */
    btn.setAttribute("aria-label","Follow-up sent, click to undo");countDue();
  });
});
/* Cycle 37 (915): demo calendar mein aaj wahi din hai jo asal mein
   hai, hamesha Tuesday nahi */
(function(){var names=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
  var todayName=names[new Date().getDay()];
  document.querySelectorAll(".calmini [data-day]").forEach(function(day){
    var isToday=day.getAttribute("data-day")===todayName;
    day.classList.toggle("today",isToday);
    var b=day.querySelector("b");
    if(b)b.textContent=day.getAttribute("data-day").slice(0,3)+(isToday?", today":"");
  });})();
/* Cycle 39 (955): demo ki tareekhein aaj ke hisaab se hain, guzra
   hua din posted hai aur anay walay din ready/draft hain */
document.querySelectorAll("[data-when-offset]").forEach(function(el){
  var off=Number(el.getAttribute("data-when-offset"))||0;
  var d=new Date();d.setDate(d.getDate()+off);
  var names39=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  var label39=off===0?"today":off===1?"tomorrow":off===-1?"yesterday":names39[d.getDay()];
  el.textContent=label39+" "+el.getAttribute("data-when-time");
});
document.querySelectorAll(".calmini [data-day]").forEach(function(day){
  day.addEventListener("click",function(){
    document.querySelectorAll(".calmini [data-day]").forEach(function(d){d.classList.remove("picked");d.setAttribute("aria-pressed","false");}); /* Cycle 38 (925) */
    day.classList.add("picked");day.setAttribute("aria-pressed","true");
    var names39=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
    var off39=(names39.indexOf(day.dataset.day)-new Date().getDay()+7)%7;
    var date39=new Date();date39.setDate(date39.getDate()+off39);
    var dateText39=date39.toLocaleDateString("en",{day:"numeric",month:"long"});
    document.getElementById("cal-note").textContent=
      day.dataset.day+" picked ("+(off39===0?"today, ":"")+dateText39+"). In the tool the composer opens with that date and the platform's best time already set.";
  });
});
/* Dynamic rang data-dyn se lagta hai, inline style nahi (CSP sakht hai) */
function applyDyn(root){root.querySelectorAll("[data-dyn]").forEach(el=>{el.style.cssText=el.dataset.dyn;el.removeAttribute("data-dyn");});}
applyDyn(document);
new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType===1){if(n.dataset&&n.dataset.dyn){n.style.cssText=n.dataset.dyn;n.removeAttribute("data-dyn");}applyDyn(n);}}))).observe(document.body,{childList:true,subtree:true}); /* Cycle 35 (865): har keystroke par poora document scan nahi hota */


// Cycle 21 (570): caption URL/query mein nahi jata (server log aur
// browser history mein reh jata tha). Wahi browser ki session
// storage se tool tak jata hai, server ko kuch nahi bheja jata.
var tryForm=document.getElementById("try-form");
if(tryForm)tryForm.addEventListener("submit",function(e){
  e.preventDefault();
  // Cycle 22 (592): lamba comment/media link chup chaap kat kar
  // tool nahi jata, yahin saaf rukta hai
  var seg2=window.Intl&&Intl.Segmenter?new Intl.Segmenter("en",{granularity:"grapheme"}):null;
  var gcount=function(t){return seg2?Array.from(seg2.segment(t)).length:Array.from(t).length;};
  // Cycle 25 (659): first comment limit is the platform's own,
  // same as the tool. X is 280, Facebook allows more.
  var info2=PLATFORMS.find(function(p){return p.name===trySelect.value;})||PLATFORMS[0];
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
      platform:trySelect.value,text:tryText.value,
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
  /* after the page itself has loaded */
  addEventListener("load",function(){setTimeout(function(){navigator.serviceWorker.register("../sw.js").catch(function(){});},1500);});
}

/* Questions page: search in questions and answers */
(function(){
  var box=document.getElementById("faq-finder");if(!box)return;
  var q=document.getElementById("faq-search"),st=document.getElementById("faq-status"),
    all=[].slice.call(document.querySelectorAll("#faq-answers details"));
  q.addEventListener("input",function(){
    var words=q.value.trim().toLowerCase().split(/\s+/).filter(Boolean),n=0;
    all.forEach(function(d){
      var t=d.textContent.toLowerCase();
      d.hidden=!words.every(function(w){return t.indexOf(w)>=0;});if(!d.hidden)n++;
    });
    st.textContent=!words.length?"":n?n+(n===1?" answer":" answers"):"No answer here. Try the Help center.";
  });
  box.hidden=false;
})();
