/* Team Carousel files are edited independently of caption and publishing state. */
(() => {
  "use strict";
  const perFile = 512 * 1024, perDraft = 2 * 1024 * 1024, maxItems = 10;
  const backupFormat = "omnisocial-team-carousel", backupLimit = 3 * 1024 * 1024;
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
  const digest = async buffer => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", buffer)),
    byte => byte.toString(16).padStart(2,"0")).join("");
  const keys = (obj, wanted) => !!obj && typeof obj === "object" && !Array.isArray(obj) &&
    Object.keys(obj).length === wanted.length && wanted.every(key => Object.hasOwn(obj,key));
  function reference(value) {
    if (typeof value !== "string" || value.length > 1200 || !value.toLowerCase().startsWith("https://") ||
        /[\s\\?#]/u.test(value)) throw new Error("The backup contains an invalid slide link.");
    const url = new URL(value), host = url.hostname.replace(/\.$/, "");
    if (url.username || url.password || url.port || !host.includes(".") || /^[\d.]+$/.test(host) ||
        /\.(localhost|local|internal|lan|home|onion)$/i.test(host) || url.href.length > 1200)
      throw new Error("The backup contains an invalid slide link.");
    return url.href;
  }
  async function parseBackup(file) {
    if (!file.size || file.size > backupLimit) throw new Error("Choose a slide backup smaller than 3 MiB.");
    let data;
    try { data = JSON.parse(await file.text()); }
    catch { throw new Error("This file is not a readable slide backup."); }
    if (!keys(data, ["format","version","slides"]) || data.format !== backupFormat || data.version !== 1 ||
        !Array.isArray(data.slides) || data.slides.length < 2 || data.slides.length > maxItems)
      throw new Error("Choose an OmniSocial slide backup with 2–10 slides.");
    const restored = [];
    let total = 0;
    for (const item of data.slides) {
      if (typeof item?.name !== "string" || item.name.length > 120 || !item.name.trim() ||
          /[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(item.name) ||
          !["image","video"].includes(item.kind))
        throw new Error("A slide in this backup has an invalid label or format.");
      const base = {id:"slide_" + crypto.randomUUID(), name:item.name.trim(), kind:item.kind};
      if (keys(item, ["name","kind","url"])) {
        restored.push({...base, url:reference(item.url)});
      } else {
        const original = item.original;
        if (!keys(item, ["name","kind","original"]) || item.kind !== "image" ||
            !keys(original, ["content_type","data_base64","sha256"]) || !formats.has(original.content_type) ||
            typeof original.data_base64 !== "string" || original.data_base64.length > Math.ceil(perFile/3)*4 ||
            typeof original.sha256 !== "string" || !/^[0-9a-f]{64}$/.test(original.sha256))
          throw new Error("The backup contains an unsupported original file.");
        let binary;
        try { binary = atob(original.data_base64); }
        catch { throw new Error("The backup contains unreadable image data."); }
        const size = binary.length;
        total += size;
        if (!size || size > perFile || total > perDraft || btoa(binary) !== original.data_base64)
          throw new Error("The backup exceeds the original file limits or contains invalid image data.");
        const bytes = Uint8Array.from(binary, ch => ch.charCodeAt(0));
        if (await digest(bytes) !== original.sha256)
          throw new Error("A slide did not match its backup checksum. No slides were changed.");
        restored.push({...base, size, original:{content_type:original.content_type,data_base64:original.data_base64}});
      }
    }
    return restored;
  }
  function open({postId, mayEdit, session, request, confirmDiscard, onReviewReceipt}) {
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
    const backup = node("details", "", "field");
    backup.append(node("summary", "Slide backup"));
    const downloadBackup = button("Download slide backup", () => void exportBackup());
    const restoreFile = node("input");
    restoreFile.type = "file";
    restoreFile.id = "hosted-carousel-restore";
    restoreFile.accept = ".json,application/json";
    const restoreLabel = node("label", "Restore slides from backup", "flabel");
    restoreLabel.htmlFor = restoreFile.id;
    const restoreTools = node("div", "", "field");
    restoreTools.append(restoreLabel, restoreFile);
    backup.append(node("p", "The file contains saved originals and links in order. Keep it private. Captions, approvals and sign-in details are not included.", "hintline"),
      downloadBackup, restoreTools);
    actions.append(reload, close, save);
    const box = node("div", "", "ask-pad");
    box.append(title, hint, status, list, tools, backup, actions);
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
      downloadBackup.disabled = !loaded || dirty || busy || items.length < 2;
      restoreTools.hidden = !mayEdit;
      restoreFile.disabled = !loaded || busy;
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
        if (current()) {
          apply(data);
          const moved = data.review_receipt && onReviewReceipt?.(data.review_receipt) !== true;
          setStatus("Carousel media saved. Nothing was published." +
            (moved ? " Queue changed separately. Refresh and review the current post before deciding." : ""));
        }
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
    async function exportBackup() {
      if (!current() || downloadBackup.disabled) return;
      busy = true; render(); setStatus("Preparing saved slide backup…");
      try {
        const exported = [];
        let totalBytes = 0;
        for (const item of items) {
          if (!current()) return;
          if (savedKey(item)) {
            const size = item.original.size_bytes;
            totalBytes += size;
            if (!Number.isSafeInteger(size) || size < 1 || size > perFile || totalBytes > perDraft)
              throw new Error("A saved original is above the backup limit.");
            const blob = await fetchOriginal(item);
            const sha256 = await digest(await blob.arrayBuffer());
            exported.push({name:item.name,kind:"image",original:{
              content_type:blob.type,data_base64:await readFile(blob),sha256
            }});
          } else {
            exported.push({name:item.name,kind:item.kind,url:reference(item.url)});
          }
        }
        if (!current()) return;
        // No mixed-revision backups if someone edits while files are downloading.
        const latest = await request(path,{cache:"no-store",redirect:"error"});
        if (!current()) return;
        if (latest?.revision !== revision) throw new Error("The saved slides changed. Reload them before downloading a backup.");
        const blob = new Blob([JSON.stringify({format:backupFormat,version:1,slides:exported})],{type:"application/json"});
        if (blob.size > backupLimit) throw new Error("The slide backup is too large.");
        const url = URL.createObjectURL(blob), a = node("a");
        a.href = url; a.download = "omnisocial-carousel-slides.json";
        document.body.append(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
        setStatus("Slide backup downloaded. Keep this file private.");
      } catch (error) { setStatus(error.message || "Could not back up saved slides."); }
      finally { finish(); }
    }
    restoreFile.addEventListener("change", async () => {
      const file = restoreFile.files?.[0];
      restoreFile.value = "";
      if (!file || !current() || !mayEdit || !loaded || busy) return;
      busy = true; render();
      try {
        const restored = await parseBackup(file);
        if (!current()) return;
        const ok = await confirmDiscard("Load " + restored.length +
          " slides from this file? This replaces the slide selection in this window. Nothing on the server changes until you save.");
        if (!ok || !current()) return;
        releasePreview();
        items = restored; dirty = true;
        setStatus("Backup loaded. Review the slide order, then choose Save carousel media. Nothing was published.");
      } catch (error) { setStatus(error.message || "Could not read the slide backup."); }
      finally { finish(); }
    });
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
