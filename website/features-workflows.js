/* The same anchor links work with no JavaScript. When enhanced, show one
   workbench at a time without losing the browser’s direct links and history. */
(function(){
  const browser=document.querySelector(".workflow-browser");
  if(!browser)return;
  const details=browser.querySelector(".workflow-nav details");
  const summary=details.querySelector("summary");
  const items=[...details.querySelectorAll('a[href^="#"]')].map(link=>{
    const hash=link.hash,target=document.getElementById(hash.slice(1));
    return {link,hash,target,pane:target?.closest(".workflow-pane")};
  });
  if(!items.length||items.some(item=>!item.pane))return;
  const phone=matchMedia("(max-width: 740px)");
  const byHash=hash=>items.find(item=>item.hash===hash);
  function show(item){
    items.forEach(entry=>{
      entry.pane.hidden=entry!==item;
      if(entry===item)entry.link.setAttribute("aria-current","location");
      else entry.link.removeAttribute("aria-current");
    });
    summary.setAttribute("aria-label",summary.textContent.trim()+": "+item.link.textContent.trim());
  }
  function layout(){
    // Don't hide a focused link during a resize.
    details.open=!phone.matches||details.contains(document.activeElement);
  }
  details.addEventListener("click",event=>{
    const item=items.find(entry=>entry.link===event.target.closest("a"));
    if(!item||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    show(item);
    if(phone.matches)details.open=false;
    // Let the real fragment set focus, scroll and add one history entry.
  });
  function reveal(item){
    // Keep the mobile task selector in view when opening any workflow.
    (phone.matches?browser:item.target).scrollIntoView({block:"start"});
  }
  window.addEventListener("hashchange",()=>{
    const item=byHash(location.hash);
    show(item||items[0]);
    // Back/Forward may target a panel that was still hidden when restoration ran.
    if(item){item.target.focus({preventScroll:true});reveal(item);}
  });
  phone.addEventListener("change",layout);
  show(byHash(location.hash)||items[0]);
  layout();
  window.addEventListener("load",()=>{
    const item=byHash(location.hash);
    if(phone.matches&&item)reveal(item);
  },{once:true});
})();
