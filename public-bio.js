(() => {
  const get = id => document.getElementById(id);
  const panel = get("public-bio"), status = panel.querySelector("[role=status]");
  const title = panel.querySelector("input"), theme = panel.querySelector("select");
  const live = get("bio-live"), manage = get("bio-manage");
  const refresh = get("bio-refresh"), publish = get("bio-publish"), remove = get("bio-unpublish");
  let version, scope, busy = false;
  function clear() {
    manage.hidden = true;
    live.replaceChildren();
    status.textContent = title.value = "";
    version = scope = null;
  }
  function show(page, owner) {
    clear();
    scope = owner;
    version = page?.version || null;
    if (page) {
      const link = document.createElement("a");
      link.href = backend.url.replace(/\/$/,"")+"/bio/"+encodeURIComponent(page.id);
      link.textContent = link.href;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      live.append(link);
      page.links.forEach((item,i) => {
        const line = document.createElement("p");
        line.textContent = item.name+" · "+item.url+" · "+page.clicks[i]+" clicks";
        live.append(line);
      });
    }
    status.textContent = page ? "Published. Counts include repeat visits and automated requests." : "No public page.";
    title.value = page?.title || "";
    theme.value = page?.theme || "light";
    remove.hidden = !page;
    manage.hidden = false;
  }
  async function request(method) {
    if (busy) return;
    const owner = personalBrowserMutationScope(), epoch = authEpoch;
    if (!backend.token || !owner || (method!=="GET" && scope!==owner)) {
      clear();
      status.textContent = "Sign in to your Personal account and check the page again.";
      return;
    }
    const current = () => owner===personalBrowserMutationScope() && epoch===authEpoch && panel.open && currentSection==="settings";
    busy = refresh.disabled = publish.disabled = remove.disabled = true;
    try {
      const body = {version};
      if (method==="PUT") {
        const snapshot = bioMutationSnapshot();
        if (!snapshot) return bioLinksChanged();
        body.title = title.value.trim();
        body.theme = theme.value;
        body.links = bio.map(b=>({name:b.name,url:safeBioUrl(b.url)}));
        if (!body.title || !bio.length || bio.length>20 || body.links.some(b=>!b.url?.startsWith("https://") || !b.name?.trim() || b.name.length>100)) {
          status.textContent = "Enter a title and save 1–20 HTTPS links with names up to 100 characters.";
          return;
        }
        const details = document.createElement("ol");
        for (const link of body.links) {
          const item=document.createElement("li");
          item.textContent=link.name+" — "+link.url;
          details.append(item);
        }
        if (!await askConfirm("Publish “"+body.title+"” publicly on "+new URL(backend.url).host+"?",{safeDefault:true,details,okLabel:"Publish page"})) return;
        if (!bioMutationStillCurrent(snapshot)) return bioLinksChanged();
      } else if (method==="DELETE" && !await askConfirm("Remove the public page and its click counts? Library links will remain.",{safeDefault:true,okLabel:"Unpublish"})) return;
      if (!current()) return;
      status.textContent = "Checking the server…";
      const data = await beFetch("/api/public-bio",{method,body:method==="GET"?undefined:JSON.stringify(body)});
      if (current()) show(data.page,owner);
    } catch {
      if (current()) {
        clear();
        status.textContent = "Could not confirm the page. Check your server version and refresh before retrying.";
      }
    } finally {
      busy = refresh.disabled = publish.disabled = remove.disabled = false;
    }
  }
  get("bio-open").onclick = () => {
    openSection("settings");
    panel.open = true;
    requestAnimationFrame(() => {
      if (currentSection==="settings") panel.querySelector("summary").focus();
    });
  };
  refresh.onclick = () => request("GET");
  publish.onclick = () => request("PUT");
  remove.onclick = () => request("DELETE");
  panel.addEventListener("toggle",()=>{if(!panel.open) clear();});
  new MutationObserver(()=>{if(currentSection!=="settings"){panel.open=false;clear();}})
    .observe(get("s-settings"),{attributes:true,attributeFilter:["class"]});
  window.addEventListener("storage",e=>{if(!e.key||e.key==="sm-backend") clear();});
})();
