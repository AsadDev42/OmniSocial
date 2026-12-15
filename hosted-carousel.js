/* Team Carousel files are edited independently of caption and publishing state. */
(() => {
  "use strict";
  const perFile = 512 * 1024, perDraft = 2 * 1024 * 1024, maxItems = 10;
  const formats = new Set(["image/png", "image/jpeg"]);
  let active;
  function node(tag, text, cls) {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  }
  function button(text, run, cls = "ghost small") {
    const el = node("button", text, cls);
    el.type = "button";
    el.addEventListener("click", run);
    return el;
  }
  function readFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.addEventListener("load", () => resolve(String(reader.result).split(",")[1]), {once:true});
      reader.addEventListener("error", reject, {once:true});
      reader.readAsDataURL(file);
    });
  }
  function open({postId, mayEdit, session, request, confirmDiscard}) {
    if (active?.open) return;
    const sid = session();
    const path = "/api/posts/" + postId + "/carousel-references";
    const dialog = node("dialog", "", "ask employee-dialog");
    active = dialog;
    const title = node("h2", "Team carousel media", "sheet-title");
    title.id = "hosted-carousel-title";
    dialog.setAttribute("aria-labelledby", title.id);
    const hint = node("p", "Use these files in the order shown. Saving media does not publish the post.", "desc");
    const status = node("p", "Loading saved slides…", "desc");
    status.setAttribute("role", "status");
    const list = node("ol", "", "queue-carousel-assets");
    const tools = node("div", "", "field");
    const actions = node("div", "", "ask-actions");
    const close = button("Close", () => void attemptClose());
    const reload = button("Reload slides", async () => {
      if (!current()) return void attemptClose();
      if (!dirty || await confirmDiscard("Discard unsaved changes and reload saved slides?")) void load();
    });
    const save = button("Save carousel media", () => void persist(), "btn");
    const input = node("input");
    input.type = "file";
    input.id = "hosted-carousel-files";
    input.accept = "image/png,image/jpeg";
    input.multiple = true;
    const label = node("label", "Add original images", "flabel");
    label.htmlFor = input.id;
    tools.append(label, input, node("p", "PNG or JPEG, up to 512 KiB and 12 megapixels each (8,192 pixels per side), and 2 MiB total. Save 2–10 slides, or remove them all.", "hintline"));
    actions.append(reload, close, save);
    const box = node("div", "", "ask-pad");
    box.append(title, hint, status, list, tools, actions);
    dialog.append(box);
    document.body.append(dialog);
    let items = [], revision = 0, loaded = false, busy = false, dirty = false, requestGeneration = 0;
    let preview;
    const openNow = () => active === dialog && dialog.open;
    const current = () => openNow() && session() === sid;
    async function attemptClose() {
      if (busy) return;
      if (!current() || !dirty || await confirmDiscard("Discard unsaved Carousel media changes?"))
        dialog.close();
    }
    function finish() {
      if (!openNow()) return;
      busy = false;
      if (!current()) {
        releasePreview();
        items = []; dirty = false; loaded = false;
        status.textContent = "The server session changed. Close this view and open it again after signing in.";
      }
      render();
    }
    const setStatus = message => { if (current()) status.textContent = message; };
    const savedKey = (item) => item.original && !item.original.data_base64;
    const validTotal = () => items.reduce((total,item) => total + (item.size || item.original?.size_bytes || 0), 0) <= perDraft;
    function releasePreview() {
      if (preview?.objectURL) URL.revokeObjectURL(preview.objectURL);
      preview = undefined;
    }
    async function togglePreview(item) {
      if (!current() || busy) return;
      const wasOpen = preview?.id === item.id;
      releasePreview();
      if (wasOpen) { render(); return; }
      const selection = preview = {id:item.id};
      if (!savedKey(item)) {
        selection.src = "data:" + item.original.content_type + ";base64," + item.original.data_base64;
        render();
        return;
      }
      render();
      try {
        const blob = await fetchOriginal(item);
        if (!current() || preview !== selection) return;
        selection.src = selection.objectURL = URL.createObjectURL(blob);
      } catch {
        if (!current() || preview !== selection) return;
        selection.error = true;
      }
      render();
    }
    function render() {
      const focused = document.activeElement;
      const focusKey = focused?.dataset?.carouselFocus;
      list.replaceChildren();
      tools.hidden = !mayEdit;
      input.disabled = !loaded || busy;
      reload.disabled = busy;
      save.hidden = !mayEdit;
      save.disabled = !loaded || !dirty || busy || items.length === 1 || !validTotal();
      close.disabled = busy;
      for (const [index,item] of items.entries()) {
        const row = node("li");
        row.append(node("strong", item.name));
        const rowActions = node("div", "", "row");
        let panel;
        if (item.original) {
          const expanded = preview?.id === item.id;
          const previewBtn = button(expanded ? "Hide preview" : "Preview", () => void togglePreview(item));
          previewBtn.setAttribute("aria-label", (expanded ? "Hide preview for " : "Preview ") + item.name);
          previewBtn.setAttribute("aria-expanded", String(expanded));
          previewBtn.dataset.carouselFocus = "preview:" + item.id;
          previewBtn.disabled = busy;
          rowActions.append(previewBtn);
          if (expanded) {
            panel = node("div", "", "team-carousel-preview");
            panel.id = "team-carousel-preview-" + item.id;
            previewBtn.setAttribute("aria-controls", panel.id);
            if (preview.src) {
              const image = node("img");
              image.alt = "Slide " + (index+1) + ": " + item.name;
              image.addEventListener("error", () => {
                if (panel.isConnected) panel.replaceChildren(node("p", "Preview unavailable. Try a readable PNG or JPEG.", "hintline"));
              }, {once:true});
              image.src = preview.src;
              panel.append(image);
            } else {
              const message = node("p", preview.error ? "Preview unavailable. Try opening the slide again." : "Loading preview…", "hintline");
              message.setAttribute("role", "status");
              panel.append(message);
            }
          }
        }
        if (savedKey(item)) rowActions.append(button("Download slide " + (index+1), () => void download(item)));
        else if (item.original) row.append(node("p", "New file, not saved yet", "hintline"));
        else if (typeof item.url === "string" && item.url.startsWith("https://")) {
          const a = node("a", "Open slide " + (index+1) + " link", "plain");
          a.href = item.url; a.target = "_blank"; a.rel = "noopener noreferrer"; rowActions.append(a);
        }
        if (mayEdit) {
          const reorder = delta => {
            if (!current() || busy) return;
            const to = index + delta;
            [items[to],items[index]] = [items[index],items[to]];
            dirty = true; render();
            setStatus(item.name + " is now slide " + (to+1) + ".");
          };
          const up = button("Move up", () => reorder(-1), "plain");
          const down = button("Move down", () => reorder(1), "plain");
          const remove = button("Remove", () => {
            if (!current() || busy) return;
            if (preview?.id === item.id) releasePreview();
            items.splice(index,1); dirty = true; render();
            setStatus(items.length === 1 ? "Add another slide or remove the last one before saving." : "Slide removed. Save to keep this change.");
          },"plain");
          for (const [control,action] of [[up,"Move up"],[down,"Move down"],[remove,"Remove"]]) {
            control.dataset.carouselFocus = action + ":" + item.id;
            control.setAttribute("aria-label", action + " " + item.name);
            control.disabled = busy || control === up && index === 0 || control === down && index === items.length - 1;
          }
          rowActions.append(up,down,remove);
        }
        row.append(rowActions);
        if (panel) row.append(panel);
        list.append(row);
      }
      const restore = [...list.querySelectorAll("[data-carousel-focus]")].find(el => el.dataset.carouselFocus === focusKey);
      if (restore && !restore.disabled) restore.focus();
      else if (focusKey) (input.disabled || !mayEdit ? close : input).focus();
    }
    function apply(data) {
      if (!Number.isInteger(data?.revision) || !Array.isArray(data.items)) throw new Error("The server did not return a saved carousel.");
      releasePreview();
      items = data.items; revision = data.revision; loaded = true; dirty = false;
      setStatus(items.length === 0 ? "No saved slides yet." : items.length + " saved slides.");
    }
    async function load() {
      const gen = ++requestGeneration; releasePreview(); busy = true; loaded = false; render(); setStatus("Loading saved slides…");
      try {
        const data = await request(path, {cache:"no-store", redirect:"error"});
        if (current() && gen === requestGeneration) apply(data);
      } catch (error) {
        if (current()) {
          items = [];
          setStatus(error.status === 404 ? "Team carousel media is unavailable on this server or for this post." : error.message);
        }
      } finally {
        if (gen === requestGeneration) finish();
      }
    }
    async function persist() {
      if (!current() || busy || !mayEdit || save.disabled) return;
      busy = true; render(); setStatus("Saving original files…");
      try {
        const payload = items.map(({size, ...item}) => item);
        const data = await request(path, {
          method:"PUT", cache:"no-store", redirect:"error",
          body:JSON.stringify({version:1, revision, items:payload}),
        });
        if (current()) { apply(data); setStatus("Carousel media saved. Nothing was published."); }
      } catch (error) {
        if (current()) setStatus(error.status === 409
          ? "The carousel changed on the server. Your unsaved selection is still here. Reload slides to start from the saved version."
          : error.message);
      } finally { finish(); }
    }
    async function fetchOriginal(item) {
      const blob = await request(path + "/" + encodeURIComponent(item.id) + "/original",
        {cache:"no-store", redirect:"error"}, "blob");
      if (blob.type !== item.original.content_type || !formats.has(blob.type) ||
          blob.size !== item.original.size_bytes) throw new Error("The server did not return the saved original.");
      return blob;
    }
    async function download(item) {
      if (!current()) return;
      try {
        const blob = await fetchOriginal(item);
        if (!current()) return;
        const url = URL.createObjectURL(blob), a = node("a");
        a.href = url; a.download = (item.name || "carousel-image").replace(/[\\/:*?"<>|]+/g, "-");
        document.body.append(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
      } catch (error) { if (current()) setStatus(error.message); }
    }
    input.addEventListener("change", async () => {
      if (!current() || busy || !mayEdit) return;
      const files = [...input.files];
      input.value = "";
      if (!files.length) return;
      const existingSize = items.reduce((total,item) => total + (item.size || item.original?.size_bytes || 0), 0);
      if (items.length + files.length > maxItems || existingSize + files.reduce((total,file) => total + file.size, 0) > perDraft ||
          files.some(file => !formats.has(file.type) || !file.size || file.size > perFile)) {
        setStatus("These files exceed the limit. Choose PNG or JPEG images up to 512 KiB each, with no more than 10 slides and 2 MiB total.");
        return;
      }
      busy = true; render();
      try {
        const uploads = await Promise.all(files.map(async file => ({
          id: "slide_" + crypto.randomUUID(), kind:"image", name:file.name.slice(0,120), size:file.size,
          original:{content_type:file.type, data_base64:await readFile(file)},
        })));
        if (current()) {
          items.push(...uploads); dirty = true;
          setStatus(items.length===1?"Add one more slide before saving.":"New slides added. Save to keep them.");
        }
      } catch { setStatus("A file could not be read. Choose it again."); }
      finally { finish(); }
    });
    dialog.addEventListener("cancel", event => { event.preventDefault(); void attemptClose(); });
    dialog.addEventListener("close", () => { releasePreview(); if (active === dialog) active = null; dialog.remove(); });
    dialog.showModal();
    void load();
  }
  window.OmniHostedCarousel = {open, leave:()=>active?.close()};
})();
