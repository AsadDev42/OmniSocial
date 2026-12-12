var themeBtn=document.getElementById("theme-toggle");
function paintTheme(){var light=document.documentElement.dataset.theme==="light";
  themeBtn.textContent=light?"Dark theme":"Light theme";themeBtn.setAttribute("aria-label",light?"Switch to dark theme":"Switch to light theme");}
themeBtn.addEventListener("click",function(){var next=document.documentElement.dataset.theme==="light"?"dark":"light";
  document.documentElement.dataset.theme=next;try{localStorage.setItem("sm-theme",next)}catch(e){}paintTheme();});
paintTheme();
document.documentElement.classList.add("js");

function wireTabs(tabs,onPick){
  tabs.forEach(function(tab,i){
    tab.addEventListener("click",function(){onPick(tab);});
    tab.addEventListener("keydown",function(e){
      var j=null;
      if(e.key==="ArrowRight")j=(i+1)%tabs.length;
      else if(e.key==="ArrowLeft")j=(i-1+tabs.length)%tabs.length;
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

var PLATFORMS=[{"name": "Instagram", "limit": 2200, "who": "@pixel_2tech", "handle": "Pixel2Tech", "color": "#e1306c"}, {"name": "Facebook Page", "limit": 63206, "who": "Pixel2Tech", "handle": "Pixel2Tech", "color": "#1877f2"}, {"name": "Facebook Group", "limit": 63206, "who": "Group name", "handle": "Pixel2Tech", "color": "#1877f2"}, {"name": "LinkedIn Profile", "limit": 3000, "who": "Asad Farooq", "handle": "Asad Farooq", "color": "#0a66c2"}, {"name": "LinkedIn Page", "limit": 3000, "who": "Pixel2Tech", "handle": "Pixel2Tech", "color": "#0a66c2"}, {"name": "YouTube", "limit": 5000, "who": "@Pixel2Tech", "handle": "Pixel2Tech", "color": "#ff0000"}, {"name": "TikTok", "limit": 2200, "who": "@pixel2tech", "handle": "Pixel2Tech", "color": "#69c9d0"}, {"name": "X (Twitter)", "limit": 280, "who": "@asadfarooq", "handle": "Asad Farooq", "color": "#e7e9ea"}, {"name": "Threads", "limit": 500, "who": "@asadf_creations", "handle": "Asad Farooq", "color": "#aaaaaa"}, {"name": "Pinterest", "limit": 500, "who": "Pixel2Tech", "handle": "Pixel2Tech", "color": "#e60023"}, {"name": "Snapchat", "limit": 250, "who": "pixel2tech", "handle": "Pixel2Tech", "color": "#f7e600"}, {"name": "WhatsApp Business", "limit": 4096, "who": "Pixel2Tech", "handle": "Pixel2Tech", "color": "#25d366"}, {"name": "Telegram Channel", "limit": 4096, "who": "@pixel2tech", "handle": "Pixel2Tech", "color": "#229ed9"}, {"name": "Discord", "limit": 2000, "who": "Pixel2Tech", "handle": "Pixel2Tech", "color": "#5865f2"}, {"name": "Reddit", "limit": 40000, "who": "u/pixel2tech", "handle": "Pixel2Tech", "color": "#ff4500"}, {"name": "Google Business Profile", "limit": 1500, "who": "Pixel2Tech", "handle": "Pixel2Tech", "color": "#4285f4"}, {"name": "Bluesky", "limit": 300, "who": "@pixel2tech.bsky.social", "handle": "Pixel2Tech", "color": "#0085ff"}, {"name": "Mastodon", "limit": 500, "who": "@pixel2tech@mastodon.social", "handle": "Pixel2Tech", "color": "#6364ff"}, {"name": "Tumblr", "limit": 4096, "who": "pixel2tech", "handle": "Pixel2Tech", "color": "#36465d"}];
var pvPlatform="Instagram";
var tryText=document.getElementById("try-text");
var trySelect=document.getElementById("try-platform");
trySelect.innerHTML=PLATFORMS.map(function(p){return '<option>'+p.name+'</option>';}).join("");
function escHtml(x){return String(x).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
function avatarTextColor(hex){var mm=/^#([0-9a-f]{6})$/i.exec(String(hex||''));if(!mm)return '#fff';var n=parseInt(mm[1],16),lum=(0.2126*(n>>16&255)+0.7152*(n>>8&255)+0.0722*(n&255))/255;return lum>0.6?'#141415':'#fff';}
function pvTags(t){return escHtml(t).replace(/(#[\p{L}\p{N}_]+)/gu,'<span class="pv-tag">$1</span>');}
function renderTry(){
  var info=PLATFORMS.find(function(p){return p.name===pvPlatform;})||PLATFORMS[0];
  var lim=info.limit,text=tryText.value;
  var media=document.getElementById("try-media").value.trim();
  var comment=document.getElementById("try-comment").value.trim();
  var visible=text.slice(0,lim),cut=text.slice(lim,lim+280);
  var initials=info.who.replace(/^@/,"").split(/[\s._-]+/).filter(Boolean).slice(0,2).map(function(x){return x[0].toUpperCase();}).join("")||"OS";
  document.getElementById("try-card").innerHTML=
    '<div class="pv-profile"><span class="pv-avatar" data-dyn="background:'+escHtml(info.color)+';color:'+avatarTextColor(info.color)+'" aria-hidden="true">'+escHtml(initials)+'</span>'+
    '<span><span class="pv-name">'+escHtml(info.who)+'</span><br><span class="pv-handle">'+escHtml(info.handle)+'</span></span>'+
    '<span class="pv-platform">'+escHtml(info.name)+'</span></div>'+
    '<div class="txt">'+(text?pvTags(visible)+(cut?'<span class="pv-cut" title="Past the limit">'+pvTags(cut)+(text.length>lim+280?"…":"")+'</span>':""):'<span class="muted">Type something above and it shows up here.</span>')+'</div>'+
    (media?'<div class="pv-media-box">Photo / video<br>'+escHtml(media)+'</div>':"")+
    (comment?'<div class="pv-comment"><b>'+escHtml(info.handle)+'</b> '+pvTags(comment)+'</div>':"");
  document.getElementById("try-count").innerHTML=text.length.toLocaleString("en")+" / "+lim.toLocaleString("en")+" characters"+
    (text.length>lim?' <span class="over">'+(text.length-lim).toLocaleString("en")+" over the limit, struck through in red</span>":"");
}
trySelect.addEventListener("change",function(){pvPlatform=trySelect.value;renderTry();});
["try-text","try-media","try-comment"].forEach(function(id){document.getElementById(id).addEventListener("input",renderTry);});
renderTry();

var billTabs=[].slice.call(document.querySelectorAll(".bill-tab"));
billTabs.forEach(function(tab){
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
var CYCLE=[["Draft","draft"],["Review","draft"],["Ready","ready"],["Posted","posted"]];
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
    if(btn.dataset.done)return;
    btn.dataset.done="1";btn.textContent="Follow-up sent";
    btn.className="tag tagbtn posted";
    btn.setAttribute("aria-label","Follow-up sent");
  });
});
document.querySelectorAll(".calmini [data-day]").forEach(function(day){
  day.addEventListener("click",function(){
    document.querySelectorAll(".calmini [data-day]").forEach(function(d){d.classList.remove("picked");});
    day.classList.add("picked");
    document.getElementById("cal-note").textContent=
      day.dataset.day+" picked. In the tool the composer opens with "+day.dataset.day+"'s date and the platform's best time already set.";
  });
});
/* Dynamic rang data-dyn se lagta hai, inline style nahi (CSP sakht hai) */
function applyDyn(root){root.querySelectorAll("[data-dyn]").forEach(el=>{el.style.cssText=el.dataset.dyn;el.removeAttribute("data-dyn");});}
applyDyn(document);
new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType===1)applyDyn(n.parentNode||document);}))).observe(document.body,{childList:true,subtree:true});

