/* Comment to DM: someone comments on a post and gets one message with a link.
   One form, used in Write a post and in a dialog on every post in the Queue.
   The rule format, matching and message text live in post-parts.js. */
(() => {
  "use strict";
  const P = window.OmniPostParts;
  if (!P) return;
  const ACTION = "comment-dm"; // the "omni-post-part" action any page can send to open the form
  const $ = id => document.getElementById(id);
  const WHO = "sara.k"; // example name in the preview
  const isPosted = p => p.status === "posted";
  const works = platform => P.DM_PLATFORMS.includes(platform);
  const names = list => list.length < 2 ? list.join("") : list.slice(0, -1).join(", ") + " and " + list[list.length - 1];
  const el = (tag, props = {}, ...kids) => {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v === undefined || v === false) continue;
      if (k === "class") node.className = v;
      else if (k === "on") for (const [type, fn] of Object.entries(v)) node.addEventListener(type, fn);
      else if (k in node && k !== "list" && !k.startsWith("aria")) node[k] = v;
      else node.setAttribute(k, v === true ? "" : v);
    }
    node.append(...kids.filter(x => x !== null && x !== undefined));
    return node;
  };

  /* Starting points. The user edits them. */
  const FIRST_MESSAGE = "Hi {{username}}, thanks for your comment. Here is the link:";
  const STARTS = [
    ["Free guide", "GUIDE", "Hi {{username}}, here is the free guide you asked for:"],
    ["Price list", "PRICE", "Hi {{username}}, thanks for asking. Here is our price list:"],
    ["Booking link", "BOOK", "Hi {{username}}, you can pick a time that suits you here:"],
    ["Discount code", "CODE", "Hi {{username}}, here is your discount code: [your code]"]
  ];
  // Starts of this workspace, taken over from another one or kept here.
  const ownStarts = () => (window.OmniAdExtras?.cleanStarts((typeof appPrefs === "function" ? appPrefs() : {}).dmStarts) || []).map(s => [s.label, s.words, s.message]);
  const EMPTY = { on: false, match: "word", words: "", message: FIRST_MESSAGE, link: "", reply: "", siteId: "" };

  /* ---------- the line in the caption ---------- */
  const firstWord = r => P.wordList(r.words)[0] || "";
  const captionLine = r => {
    const what = r.link.trim() || /:\s*$/.test(r.message) ? "the link" : "the details";
    return r.match === "any" ? "Comment below and I'll send you " + what + "." : "Comment " + (firstWord(r) || "GUIDE") + " and I'll send you " + what + ".";
  };
  const OUR_LINE = /^Comment [^\n]{1,60}? and I['’]ll send you the (?:link|details)\.$/m;
  function putLine(caption, line) {
    if (caption.includes(line)) return caption;
    if (OUR_LINE.test(caption)) return caption.replace(OUR_LINE, () => line);
    const tags = /\n+((?:#[^\s#]+\s*)+)$/.exec(caption); // hashtags stay last
    if (tags) return caption.slice(0, tags.index).trimEnd() + "\n\n" + line + "\n\n" + tags[1].trimEnd();
    return caption.trim() ? caption.trimEnd() + "\n\n" + line : line;
  }
  const captionAsks = (caption, r) => r.match === "any" ? /\bcomment\b/i.test(caption)
    : !!firstWord(r) && P.matches({ on: true, match: "word", words: r.words, message: "x" }, caption) !== "";

  /* ---------- the user's own pages ---------- */
  function ownPages() {
    const list = key => { try { const v = JSON.parse(localStorage.getItem(key) || "[]"); return Array.isArray(v) ? v.filter(x => x && typeof x === "object") : []; } catch { return []; } };
    const sites = list("sm-sites").filter(s => s.id && s.name)
      .map(s => ({ id: String(s.id), name: String(s.name), link: s.domain ? safeUrl(s.domain) : "" }));
    const bio = list("sm-bio").filter(b => b.name && safeUrl(b.url)).map(b => ({ name: String(b.name), link: safeUrl(b.url) }));
    return { sites, bio };
  }

  /* ---------- what the server says ---------- */
  const seen = { key: "", at: 0, state: "none", data: null, busy: null };
  const targets = new Map(); // post id -> the id the platform gave the published post
  const hooks = () => window.OmniAppHooks;
  function session(ws) {
    const h = hooks(), b = h && h.getBackend();
    return b && b.token && b.url ? [b.url, h.getSessionEpoch(), ws || h.getWorkspaceId() || ""].join("|") : "";
  }
  const wsPart = ws => { const id = ws || hooks().getWorkspaceId(); return id ? { workspace_id: id } : {}; };
  async function askServer(ws, force) {
    const key = session(ws);
    if (!key) { Object.assign(seen, { key: "", at: 0, state: "none", data: null }); return seen; }
    if (seen.key === key && seen.busy) return seen.busy;
    if (!force && seen.key === key && Date.now() - seen.at < 60000) return seen;
    if (seen.key !== key) { seen.data = null; targets.clear(); }
    Object.assign(seen, { key, state: seen.data ? seen.state : "loading" });
    const id = wsPart(ws).workspace_id;
    seen.busy = hooks().beFetch("/api/automations" + (id ? "?workspace_id=" + encodeURIComponent(id) : ""), { quietRead: true })
      .then(d => ({ state: "ok", data: { can: d.can_enable === true, connections: Array.isArray(d.connections) ? d.connections : [], rules: Array.isArray(d.automations) ? d.automations : [], posts: Array.isArray(d.post_rules) ? d.post_rules : [] } }),
        () => ({ state: "error", data: null }))
      .then(next => { if (seen.key === key) Object.assign(seen, next, { at: Date.now(), busy: null }); return seen; });
    return seen.busy;
  }
  async function findTarget(post) {
    if (!post.server_id) return "";
    if (targets.has(post.id)) return targets.get(post.id);
    try {
      const d = await hooks().beFetch("/api/queue?post_id=" + encodeURIComponent(post.server_id), { quietRead: true });
      const hit = (d.queue || []).map(q => /provider_post_id:\s*([^\s|]+)/.exec(String(q.detail || ""))).find(Boolean);
      targets.set(post.id, hit ? hit[1] : "");
    } catch { return ""; }
    return targets.get(post.id);
  }
  /* A post made in the platform's own app is known only by its link. The server looks up which post that is. */
  const sameLink = (a, b) => { const k = u => livePostLink(u).replace(/\/(?:reel|tv)\//, "/p/"); return !!k(a) && k(a) === k(b); };
  const serverRule = post => !seen.data ? null : seen.data.rules.find(a =>
    (post.server_id && Number(a.post_id) === Number(post.server_id)) ||
    (targets.get(post.id) && String(a.target_post_id || "") === targets.get(post.id) && a.platform === post.platform) ||
    (a.platform === post.platform && sameLink(a.target_post_link, post.live_url))) || null;
  /* Why the rule of a post does not run, in the server's words. Only for a post that is approved or live. */
  const whyPaused = post => { const x = ["ready", "posted"].includes(post.status) && post.server_id && seen.data ? seen.data.posts.find(r => Number(r.post_id) === Number(post.server_id)) : null; return x && x.state === "paused" && x.reason || ""; };
  const canSend = platform => seen.data ? seen.data.connections.filter(c => c && c.can_dm === true && c.platform === platform) : [];
  const pickConnection = post => { const all = canSend(post.platform); return all.find(c => sameAccount(c.label, post.account)) || (all.length === 1 ? all[0] : null); };
  const labelOf = a => { const c = a && seen.data && seen.data.connections.find(x => String(x.id) === String(a.connection_id)); return c ? c.label : ""; };
  const isOn = a => !!a && a.enabled === true && a.connection_ready === true;
  /* The link joined on by dmText, with the name still open for the server to fill in. */
  const template = r => P.dmText({ ...r, message: r.message.replace(/\{\{\s*username\s*\}\}/gi, "␟name␟") }).replace(/␟name␟/g, "{{username}}");
  const payload = r => ({
    match_type: r.match === "any" ? "any_comment" : "keyword_contains", keywords: r.match === "any" ? [] : P.wordList(r.words),
    dm_message: template(r), dm_templates: [template(r)], send_dm: true,
    public_reply_templates: P.replyList(r.reply), send_public_reply: !!r.reply
  });

  /* ---------- the form ---------- */
  function buildForm(px, { title = true, getPlatforms, getCaption, setCaption, canEditCaption, post = () => null, onChange = () => {} }) {
    let siteId = "", serial = 0;
    const id = n => "cdm-" + px + "-" + n;
    const changed = () => { clearError(); paint(); onChange(); };
    const field = (n, label, control, hint, extra) => el("div", { class: "cdm-field" },
      el("div", { class: "cdm-label" }, el("label", { class: "flabel", htmlFor: id(n) }, label), extra), control,
      hint ? el("p", { class: "hintline", id: id(n + "-hint") }, hint) : null,
      el("p", { class: "field-error", id: id(n + "-error"), hidden: true }));
    const on = el("input", { type: "checkbox", role: "switch", id: id("on"), class: "cdm-switch", "aria-describedby": id("about"), on: { change: () => { toggled(); changed(); } } });
    const words = el("input", { type: "text", id: id("words"), maxLength: 200, placeholder: "GUIDE", autocomplete: "off", spellcheck: false, "aria-describedby": id("words-hint"), on: { input: changed } });
    const message = el("textarea", { id: id("message"), rows: 3, maxLength: 900, "aria-describedby": id("message-hint"), on: { input: changed } });
    const link = el("input", { type: "url", inputMode: "url", id: id("link"), maxLength: 500, placeholder: "https://", autocomplete: "off", spellcheck: false, autocapitalize: "off", on: { input: () => { siteId = ""; changed(); } } });
    const reply = el("textarea", { id: id("reply"), rows: 2, maxLength: 1600, placeholder: "I will message you the link", "aria-describedby": id("reply-hint"), on: { input: changed } });
    const radio = (value, text) => el("label", { class: "cdm-choice" }, el("input", { type: "radio", name: id("match"), value, on: { change: changed } }), el("span", {}, text));
    const match = el("fieldset", { class: "cdm-match" }, el("legend", { class: "flabel" }, "Who gets the message"),
      radio("word", "Only comments with a word"), radio("any", "Anyone who comments"));
    const wordsField = field("words", "Word to comment", words, "Capital or small letters both work. Separate more words with commas.");
    const pages = el("div", { class: "cdm-pages" });
    const preview = el("div", { class: "cdm-preview", role: "group", "aria-label": "Preview" });
    const lineText = el("p", { class: "cdm-line-text" });
    const lineBtn = el("button", { type: "button", class: "ghost small", on: { click: useLine } });
    const lineNote = el("p", { class: "hintline", role: "status" });
    const where = el("p", { class: "cdm-note" }), state = el("div", { class: "cdm-state", role: "status" });
    const starts = el("div", { class: "cdm-starts", role: "group", "aria-label": "Start from an example" },
      el("span", { class: "hintline" }, "Start from"), ...[...STARTS, ...ownStarts()].map(s => el("button", { type: "button", class: "chipbtn", on: { click: () => start(s) } }, s[0])),
      ownStarts().length ? el("button", { type: "button", class: "plain", on: { click: dropStarts } }, "Remove copied starts") : "");
    function dropStarts() {
      const old = appPrefs().dmStarts;
      if (!setAppPrefs({ dmStarts: undefined })) return;
      [...starts.children].slice(STARTS.length + 1).forEach(b => { b.hidden = true; });
      starts.querySelector("button").focus();
      toast("Copied starts removed", () => { if (setAppPrefs({ dmStarts: old })) [...starts.children].forEach(b => { b.hidden = false; }); });
    }
    const nameBtn = el("button", { type: "button", class: "plain", on: { click: addName } }, "Add their name");
    const foot = el("div", { class: "cdm-foot" }, where, state);
    const body = el("div", { class: "cdm-body" }, title ? null : foot, starts,
      el("div", { class: "cdm-fields" }, match, wordsField,
        field("message", "Message they get", message, "{{username}} turns into the person's name.", nameBtn),
        field("link", "Link to send", link, "", null), pages,
        field("reply", "Public answer under their comment (optional)", reply, "Everyone can see it. Write up to 5, one on each line, and they take turns by chance.")),
      el("div", { class: "cdm-side" }, preview, el("div", { class: "cdm-line" }, el("span", { class: "flabel" }, "Tell people what to comment"), lineText, lineBtn, lineNote)),
      title ? foot : null);
    const root = el("section", { class: "cdm-form", "aria-labelledby": id("title") },
      el("label", { class: "cdm-head", htmlFor: id("on") },
        el("span", {}, el(title ? "strong" : "span", { id: id("title"), class: title ? "cdm-title" : "cdm-title cdm-title-small" }, title ? "Comment to DM" : "Send a message when someone comments"),
          el("span", { class: "hintline", id: id("about") }, title ? "Someone comments on this post, and they get a message with your link." : "One message for each person and post, up to 7 days after the comment.")), on),
      body);

    function raw() {
      return { on: on.checked, match: root.querySelector(`input[value="any"]`).checked ? "any" : "word",
        words: words.value, message: message.value, link: link.value, reply: reply.value, siteId };
    }
    function set(value) {
      const v = value ? { ...EMPTY, ...value } : EMPTY;
      on.checked = value ? v.on !== false : false;
      root.querySelector(`input[value="${v.match === "any" ? "any" : "word"}"]`).checked = true;
      words.value = v.words; message.value = v.message; link.value = v.link; reply.value = v.reply; siteId = v.siteId || "";
      lineNote.textContent = "";
      clearError(); paint();
    }
    function toggled() { if (on.checked) { paintPages(); if (!px.startsWith("q")) askServer(); } }
    function start([label, word, text]) {
      const before = raw();
      root.querySelector(`input[value="word"]`).checked = true;
      words.value = word; message.value = text;
      changed();
      const bracket = /\[[^\]]+\]/.exec(text);
      if (bracket) { message.focus(); message.setSelectionRange(bracket.index, bracket.index + bracket[0].length); }
      else link.focus();
      if (before.words || ![FIRST_MESSAGE, ...[...STARTS, ...ownStarts()].map(s => s[2])].includes(before.message)) toast(label + " filled in", () => { set({ ...before }); onChange(); });
    }
    function addName() {
      const a = message.selectionStart ?? message.value.length, b = message.selectionEnd ?? a;
      message.focus(); message.setRangeText("{{username}}", a, b, "end");
      message.dispatchEvent(new Event("input", { bubbles: true }));
    }
    function useLine() {
      const r = raw(), line = captionLine(r);
      if (r.match === "word" && !firstWord(r)) { fail("words", "Write the word people should comment first, for example GUIDE."); words.focus(); return; }
      if (!canEditCaption()) return copyText(line, "Copied. Paste it into the caption in the " + (post().platform === "Instagram" ? "Instagram" : "Facebook") + " app.");
      const old = getCaption(), next = putLine(old, line);
      if (next === old) { lineNote.textContent = "Already in the caption."; return; }
      setCaption(next); paintLine(r);
      lineNote.textContent = OUR_LINE.test(old) ? "Caption updated." : "Added to the caption.";
      toast(lineNote.textContent, () => { setCaption(old); lineNote.textContent = ""; paintLine(raw()); });
    }

    /* errors sit under the field they belong to */
    function clearError() {
      root.querySelectorAll(".cdm-field>.field-error").forEach(p => { p.hidden = true; p.textContent = ""; });
      [words, message, link, reply].forEach(f => f.removeAttribute("aria-invalid"));
    }
    function fail(n, text) {
      clearError();
      const p = $(id(n + "-error")), f = $(id(n));
      if (p) { p.textContent = text; p.hidden = false; }
      if (f) f.setAttribute("aria-invalid", "true");
      return text;
    }
    function check() {
      const r = raw(); let bad = null;
      if (!r.on) return "";
      const typed = r.link.trim(), ok = P.cleanDm({ message: "x", link: safeUrl(typed) });
      if (r.match === "word" && !P.wordList(r.words).length) bad = ["words", "Comment to DM: write the word people should comment, for example GUIDE."];
      else if (!r.message.trim() && !typed) bad = ["message", "Comment to DM: write the message, or add a link to send."];
      else if (typed && !(ok && ok.link)) bad = ["link", "Comment to DM: this link does not look right. It should start with https://"];
      else if (/\[[^\]\n]{2,40}\]/.test(r.message)) bad = ["message", "Comment to DM: replace " + /\[[^\]\n]{2,40}\]/.exec(r.message)[0] + " in the message with your own text."];
      else if (!typed && /:\s*$/.test(r.message)) bad = ["link", "Comment to DM: add the link to send. Your message ends as if one follows."];
      else if (P.dmText({ ...clean(r) }, "x".repeat(30)).length > 1000) bad = ["message", "Comment to DM: the message and link together are over 1,000 characters. Shorten the message."];
      const answers = r.reply.split(/\r?\n/).map(t => t.trim()).filter(Boolean);
      if (!bad && answers.length > 5) bad = ["reply", "Comment to DM: keep at most 5 public answers, one on each line. There are " + answers.length + "."];
      if (!bad && answers.some(t => t.length > 300)) bad = ["reply", "Comment to DM: keep each public answer within 300 characters."];
      if (!bad) return "";
      fail(...bad);
      const f = $(id(bad[0])); f.focus({ preventScroll: true }); f.scrollIntoView({ block: "center" });
      return bad[1];
    }
    const clean = r => P.cleanDm({ ...r, link: safeUrl(r.link.trim()) });

    /* painting */
    function paint() {
      const r = raw();
      root.classList.toggle("is-on", r.on);
      body.hidden = !r.on;
      wordsField.hidden = r.match === "any";
      if (!r.on) return;
      paintPreview(r); paintLine(r); paintWhere();
    }
    function paintPages() {
      const { sites, bio } = ownPages(), ready = sites.filter(s => s.link);
      if (!ready.length && !bio.length) {
        pages.replaceChildren(el("p", { class: "hintline" }, sites.length ? "Your pages have no web address yet, so there is no link to pick." : "Pages you make in Sites & Funnels show here once they have a web address."),
          el("button", { type: "button", class: "plain", on: { click: () => leave(() => sites.length && window.OmniSites ? window.OmniSites.openProject(sites[0].id, "publish") : openSection("sites")) } }, sites.length ? "Add a web address" : "Open Sites & Funnels"));
        return;
      }
      const opt = (value, text, disabled) => el("option", { value, disabled }, text);
      const pick = el("select", { "aria-label": "Pick one of your pages as the link", on: { change: () => {
        const [kind, i] = pick.value.split(":"), from = kind === "site" ? sites[+i] : kind === "bio" ? bio[+i] : null;
        if (!from) return;
        link.value = from.link; siteId = kind === "site" ? from.id : ""; changed(); pick.value = "";
      } } }, opt("", "Or pick one of your pages"));
      if (sites.length) pick.append(el("optgroup", { label: "Sites & Funnels" }, ...sites.map((s, i) => opt("site:" + i, s.link ? s.name : s.name + " (no web address yet)", !s.link))));
      if (bio.length) pick.append(el("optgroup", { label: "Bio links" }, ...bio.map((b, i) => opt("bio:" + i, b.name))));
      pages.replaceChildren(pick);
    }
    function paintPreview(r) {
      const say = r.match === "any" ? "Love this" : (firstWord(r) || "GUIDE");
      const text = P.dmText({ ...r, link: safeUrl(r.link.trim()) }, WHO);
      const answers = P.replyList(r.reply);
      preview.replaceChildren(
        el("p", { class: "cdm-cap" }, "They comment"), el("p", { class: "cdm-comment" }, el("b", {}, WHO), " " + say),
        ...(answers.length ? [el("p", { class: "cdm-comment cdm-mine" }, el("b", {}, "You"), " " + answers[0])] : []),
        ...(answers.length > 1 ? [el("p", { class: "hintline" }, "Or one of the other " + (answers.length - 1) + ", picked by chance")] : []),
        el("p", { class: "cdm-cap" }, "They get this message"), el("p", { class: "cdm-dm" + (text ? "" : " is-empty") }, text || "Write a message or add a link."));
    }
    function paintLine(r) {
      const caption = getCaption(), line = captionLine(r);
      lineText.textContent = line;
      const there = caption.includes(line);
      lineBtn.textContent = !canEditCaption() ? "Copy this line" : there ? "In the caption" : OUR_LINE.test(caption) ? "Update the caption" : "Add this to the caption";
      lineBtn.setAttribute("aria-disabled", String(there && canEditCaption()));
      if (!there && !captionAsks(caption, r) && r.match === "word" && firstWord(r) && caption.trim()) lineNote.textContent = "The caption does not mention " + firstWord(r) + " yet.";
      else if (/does not mention/.test(lineNote.textContent) || (!there && /^(?:Added|Already|Caption)/.test(lineNote.textContent))) lineNote.textContent = "";
    }
    function paintWhere() {
      const chosen = getPlatforms(), no = chosen.filter(n => !works(n)), yes = chosen.filter(works);
      where.hidden = !no.length;
      if (no.length) where.textContent = yes.length
        ? "This works on " + names(yes) + ". It will not run on " + names(no) + ", because Meta is the only one that allows it."
        : "This only works on Instagram and Facebook Pages. Add one of them above, or this post will not send messages.";
      paintState(yes);
    }
    function showState(text, action, run, good) {
      state.classList.toggle("is-good", !!good);
      const b = action ? el("button", { type: "button", class: "plain", on: { click: run } }, action) : null;
      const same = state.firstChild && state.firstChild.textContent === text && (state.lastChild.textContent === (action || text));
      if (!same) state.replaceChildren(el("p", {}, text), ...(b ? [b] : []));
    }
    async function paintState(platforms) {
      const mine = ++serial, p = post();
      state.hidden = !platforms.length;
      if (!platforms.length) return;
      if (!session(p && p.workspace_id))
        return showState("Not automatic yet. The Comments page shows who to message, with the text ready to copy.", "Connect an account", () => leave(() => openSection("connect")));
      if (!seen.data || seen.key !== session(p && p.workspace_id)) showState("Checking your connected accounts.");
      await askServer(p && p.workspace_id);
      if (mine !== serial) return;
      if (seen.state !== "ok") return showState("Could not check your connected accounts. The rule is still saved with the post.", "Try again", async () => { await askServer(p && p.workspace_id, true); paint(); });
      const able = platforms.filter(n => canSend(n).length);
      if (!able.length)
        return showState("No connected " + names(platforms) + " account can send messages yet. The Comments page shows who to message.", "Connect an account", () => leave(() => openSection("connect")));
      if (p && !isPosted(p) && whyPaused(p)) return showState("Not running. " + whyPaused(p));
      if (!p || !isPosted(p))
        return showState(names([...new Set(able.flatMap(n => canSend(n).map(c => c.label)))].slice(0, 3)) + " can send messages. It is not running yet. It starts only on posts that OmniSocial publishes.");
      const target = await findTarget(p);
      if (mine !== serial) return;
      const a = serverRule(p);
      if (isOn(a)) return showState("On for " + (labelOf(a) || p.account || p.platform) + ". New comments get the message by themselves.", "", null, true);
      const link = !a && !target && !!livePostLink(p.live_url) && await dmOnServer();
      if (mine !== serial) return;
      if (!a && !target && !link)
        return showState("OmniSocial did not publish this post, so nothing is sent by itself. The Comments page shows who to message.", "Open Comments", () => leave(() => openSection("comments")));
      if (!seen.data.can) return showState("Not running yet. Ask an owner or admin of the workspace to switch it on.");
      const c = pickConnection(p);
      if (!c) return showState("Not running. " + (p.account || "This account") + " is not connected with permission to send messages.", "Connect an account", () => leave(() => openSection("connect")));
      showState("Not running yet. " + c.label + " can send these messages.", "Save and switch on for " + c.label, () => root.dispatchEvent(new CustomEvent("cdm-switch-on", { bubbles: true })));
    }
    let leave = go => go();
    set(null); paintPages();
    return { root, raw, set, check, clean, paint, paintPages, words, on, id, setLeave: fn => { leave = fn; } };
  }

  /* ---------- Write a post ---------- */
  const caption = $("p-text");
  let had = false; // the open post or draft came with a rule
  const composer = buildForm("p", {
    getPlatforms: () => typeof selectedPlatforms === "function" ? selectedPlatforms() : [],
    getCaption: () => caption ? caption.value : "", canEditCaption: () => true,
    setCaption: v => { caption.value = v; caption.dispatchEvent(new Event("input", { bubbles: true })); },
    onChange: () => { if (window.__saveComposerDraft) window.__saveComposerDraft(); }
  });
  function place() {
    const home = $("cx-dm");
    if (home && composer.root.parentElement !== home) home.append(composer.root);
  }
  place();
  window.addEventListener("omni-post-parts-changed", () => queueMicrotask(place));
  window.addEventListener("load", place);
  caption?.addEventListener("input", composer.paint);
  const chips = $("platform-chips");
  if (chips) new MutationObserver(composer.paint).observe(chips, { childList: true, characterData: true, subtree: true });

  /* ---------- the Queue ---------- */
  const shortWords = r => r.match === "any" ? "any comment" : P.wordList(r.words).slice(0, 2).join(", ") + (P.wordList(r.words).length > 2 ? "..." : "");
  function badge(post) {
    const link = livePostLink(post.live_url) ? `<a class="cdm-live-link" href="${esc(livePostLink(post.live_url))}" target="_blank" rel="noopener noreferrer">Open the live post</a>` : "";
    if (!works(post.platform)) return link ? `<div class="cdm-badges">${link}</div>` : "";
    const r = P.cleanDm(post.dm), ref = Number(post.id);
    let html = "";
    if (r) {
      if (["ready", "posted"].includes(post.status) && r.on && session(post.workspace_id)) refreshBadges(post.workspace_id);
      const live = isPosted(post) && r.on && isOn(serverRule(post));
      const text = "Comment to DM: " + (r.on ? shortWords(r) : "off"), waiting = r.on && window.OmniCommentDmInbox?.waiting(post.id);
      html = `<button type="button" class="cdm-badge${r.on ? "" : " is-off"}" data-post-part="${ACTION}" data-post-ref="${ref}" aria-label="${esc(text)}. Edit">${esc(text)}</button>`
        + (waiting ? `<button type="button" class="cdm-badge is-add cdm-waiting" data-dm-act="waiting" data-dm-id="${ref}">${waiting} waiting for a DM</button>` : "")
        + (!live && r.on && whyPaused(post) ? `<span class="hintline">Not running. ${esc(whyPaused(post))}</span>` : "")
        + (live ? `<span class="cdm-on">On for ${esc(labelOf(serverRule(post)) || post.account)}</span>` : "");
    } else if (isPosted(post)) html = `<button type="button" class="cdm-badge is-add" data-post-part="${ACTION}" data-post-ref="${ref}">Add Comment to DM</button>`;
    return html || link ? `<div class="cdm-badges">${html}${link}</div>` : "";
  }
  let badgeWait = false;
  function refreshBadges(ws) {
    if (badgeWait || (seen.key === session(ws) && Date.now() - seen.at < 60000)) return;
    badgeWait = true;
    askServer(ws).then(() => { badgeWait = false; if (seen.data && (seen.data.rules.length || seen.data.posts.length) && $("s-queue")?.classList.contains("active")) preserveFocus(renderPosts); });
  }

  /* Saves the rule (or null) on the post. The server goes first, so the two never disagree quietly. */
  async function saveRule(post, rule, what, text) {
    post = posts.find(p => p.id === post.id);
    if (!post) throw new Error("This post is no longer in the queue.");
    const online = !!session(post.workspace_id), old = P.cleanDm(post.dm), a = online ? serverRule(post) : null;
    if (a && a.enabled) await hooks().beFetch("/api/automations/" + encodeURIComponent(a.id), { method: "PATCH", body: JSON.stringify({ ...wsPart(post.workspace_id), ...(rule && rule.on ? payload(rule) : { enabled: false }) }) });
    let localOnly = false;
    const history = [...(Array.isArray(post.history) ? post.history : []), { at: karachiDate(), what }].slice(-30);
    if (post.workspace_id && post.server_id) {
      if (!online) throw new Error("Log in to the server in Settings to change a team post.");
      try {
        await hooks().beFetch("/api/posts/" + post.server_id, { method: "PUT", body: JSON.stringify({ comment_dm: dmForServer({ platform: post.platform, dm: rule }), ...(text !== undefined ? { text } : {}), history: JSON.stringify(history) }) });
      } catch (e) { if (e.status !== 400 || !/unknown field|comment_dm/i.test(e.message)) throw e; localOnly = true; }
    }
    const before = { dm: post.dm, text: post.text, history: post.history };
    if (rule) post.dm = rule; else delete post.dm;
    if (text !== undefined && !localOnly) post.text = text;
    post.history = history;
    if (!store.set("sm-posts", posts)) {
      Object.assign(post, before); if (!before.dm) delete post.dm;
      throw new Error("There is no space left in this browser, so nothing was saved.");
    }
    if (a) await askServer(post.workspace_id, true);
    return { old, localOnly };
  }
  async function switchOn(post, rule) {
    const ws = post.workspace_id; await askServer(ws, true);
    const target = await findTarget(post), c = pickConnection(post), a = serverRule(post);
    if (!c) throw new Error("No connected account can send these messages.");
    const link = target || (a && a.target_post_id) ? "" : livePostLink(post.live_url);
    if (!a && !target && !(link && await dmOnServer())) throw new Error("OmniSocial cannot tell which published post this is.");
    const body = { ...wsPart(ws), ...payload(rule), ...(link ? { target_post_link: link } : {}), enabled: true };
    let d;
    if (a) d = await hooks().beFetch("/api/automations/" + encodeURIComponent(a.id), { method: "PATCH", body: JSON.stringify(body) });
    else d = await hooks().beFetch("/api/automations", { method: "POST", body: JSON.stringify({ ...body, ...(link && post.server_id ? { post_id: post.server_id } : {}), name: ("Comment to DM: " + shortWords(rule)).slice(0, 80), platform: post.platform, connection_id: c.id, target_post_id: target }) });
    await askServer(ws, true);
    if (d && d.reason && !isOn(serverRule(post))) throw new Error(d.reason);
    return isOn(serverRule(post));
  }

  /* Back to the button that opened the form. A redraw may have replaced it, so then its twin on the same page. */
  const backTo = (id, from) => {
    if (dialog) return;
    const seenNow = b => b && b.isConnected && b.checkVisibility(), page = document.querySelector(".section.active") || document;
    const twin = from && from.id ? $(from.id) : null;
    const next = [from, twin, ...page.querySelectorAll(`[data-post-part="${ACTION}"][data-post-ref="${id}"]`), page.querySelector(`[data-fkey="post-more-${id}"]`), $("chat-title-comment")].find(seenNow);
    next?.focus({ preventScroll: true });
  };
  /* The Comments page lists who should get the message, so it follows every change. A reply being typed there is kept. */
  function redraw(id) {
    preserveFocus(renderPosts); renderDash();
    if ($("s-comments")?.classList.contains("active")) {
      const typing = $("chat-reply-comment"), text = typing && typing.value, chat = typing && typing.dataset.chatId;
      renderInbox();
      const again = $("chat-reply-comment");
      if (again && text && again.dataset.chatId === chat) again.value = text;
    }
    window.dispatchEvent(new CustomEvent("omni-comment-dm-changed", { detail: { id } }));
  }
  let dialog = null;
  function openDialog(postId, from) {
    const post = posts.find(p => p.id === postId);
    if (!post) return toast("This post could not be found");
    if (dialog) dialog.close();
    let caption = post.text, dirty = false, left = false;
    const had = P.cleanDm(post.dm);
    const form = buildForm("q", { title: false, post: () => post, getPlatforms: () => [post.platform],
      getCaption: () => caption, setCaption: v => { caption = v; dirty = true; }, canEditCaption: () => !isPosted(post), onChange: () => { dirty = true; } });
    const error = el("p", { class: "field-error", role: "alert", hidden: true });
    const save = el("button", { type: "submit", class: "btn" }, "Save");
    const cancel = el("button", { type: "button", class: "ghost", on: { click: () => tryClose() } }, "Cancel");
    const remove = had ? el("button", { type: "button", class: "ghost cdm-remove", on: { click: removeRule } }, "Remove") : null;
    const snippet = post.text.replace(/\s+/g, " ").trim();
    const d = dialog = el("dialog", { class: "ask cdm-dialog", "aria-labelledby": "cdm-dialog-title" },
      el("form", { class: "ask-pad", noValidate: true, on: { submit: e => { e.preventDefault(); run(false); }, "cdm-switch-on": () => run(true) } },
        el("header", { class: "cdm-dialog-head" }, el("h2", { id: "cdm-dialog-title", class: "sheet-title" }, "Comment to DM"),
          el("p", { class: "hintline" }, post.platform + (post.account ? ", " + post.account : "") + ": " + (snippet.length > 90 ? snippet.slice(0, 90).trimEnd() + "..." : snippet))),
        el("div", { class: "cdm-dialog-body" }, form.root), error,
        el("div", { class: "ask-actions" }, remove, cancel, save)));
    const busy = v => [save, cancel, remove].forEach(b => { if (b) b.disabled = v; });
    const done = msg => { dirty = false; d.close(); redraw(post.id); return msg; };
    const wrong = (e, start = "Not saved. ") => { error.textContent = start + e.message; error.hidden = false; busy(false); };
    async function tryClose() { if (!dirty || await askConfirm("Close without saving your changes?")) d.close(); }
    async function run(turnOn) {
      error.hidden = true;
      if (form.check()) return;
      const rule = form.clean(form.raw());
      if (!rule || (!rule.on && !had)) { dirty = false; return d.close(); }
      busy(true);
      const what = "Comment to DM " + (!rule.on ? "switched off" : had ? "changed" : "added") + (rule.on ? ": " + shortWords(rule) : "");
      try {
        const saved = await saveRule(post, rule, what, caption !== post.text ? caption : undefined);
        let msg = rule.on ? "Comment to DM saved" : "Comment to DM switched off for this post";
        if (saved.localOnly) msg = "Saved in this browser. Your server does not keep this setting yet";
        if (turnOn) {
          try { msg = await switchOn(post, rule) ? "On for " + (labelOf(serverRule(post)) || post.account) : "Saved. The server has not confirmed that it is running"; }
          catch (e) { dirty = false; redraw(post.id); form.paint(); return wrong(e, "Saved, but not switched on. "); }
        }
        toast(done(msg));
      } catch (e) { wrong(e); }
    }
    async function removeRule() {
      busy(true); error.hidden = true;
      const wasOn = isOn(serverRule(post));
      try {
        const { old } = await saveRule(post, null, "Comment to DM removed");
        done();
        toast("Comment to DM removed", async () => {
          const now = posts.find(p => p.id === post.id);
          if (!now) return toast("This post is no longer in the queue");
          try {
            await saveRule(now, old, "Comment to DM put back");
            if (wasOn) await switchOn(now, old);
            redraw(now.id); backTo(now.id, from); toast("Comment to DM is back");
          } catch (e) { redraw(now.id); toast(e.message); }
        });
      } catch (e) { wrong(e); }
    }
    form.setLeave(async go => { if (dirty && !(await askConfirm("Leave without saving your changes?"))) return; left = true; d.close(); go(); });
    form.set(had || { ...EMPTY, on: true });
    d.addEventListener("cancel", e => { e.preventDefault(); tryClose(); });
    d.addEventListener("click", e => { if (e.target === d) tryClose(); });
    d.addEventListener("close", () => { d.remove(); if (dialog === d) dialog = null; if (!left) backTo(post.id, from); });
    document.body.append(d);
    d.showModal(); dirty = false;
    (had || form.words.closest("[hidden]") ? form.on : form.words).focus();
  }
  window.addEventListener("omni-post-part", e => {
    if (e.detail.action !== ACTION) return;
    closeMoreMenus(); openDialog(e.detail.id, e.detail.button);
  });

  /* ---------- a post that went live without OmniSocial ---------- */
  function openLive() {
    const today = karachiDate();
    const link = el("input", { type: "url", id: "cdm-live-link", inputMode: "url", autocomplete: "off", spellcheck: false, placeholder: "https://www.instagram.com/p/...", "aria-describedby": "cdm-live-hint", on: { input: fillAccounts } });
    const account = el("select", { id: "cdm-live-account" });
    const text = el("textarea", { id: "cdm-live-text", rows: 2, maxLength: 2000, "aria-describedby": "cdm-live-text-hint" });
    const now = new Intl.DateTimeFormat("en-GB", { timeZone: dayZone(), hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date());
    const time = el("input", { type: "time", id: "cdm-live-time", value: now });
    const date = el("input", { type: "date", id: "cdm-live-date", value: today, max: today, on: { change: () => { if (date.value !== today && time.value === now) time.value = ""; } } });
    const error = el("p", { class: "field-error", role: "alert", hidden: true });
    function fillAccounts() {
      const url = livePostLink(link.value), only = !url ? P.DM_PLATFORMS : [/instagram\.com/.test(new URL(url).hostname) ? "Instagram" : "Facebook Page"];
      const keep = account.value;
      account.replaceChildren(...only.map(platform => el("optgroup", { label: platform },
        ...accountsForPlatform(platform).map(h => el("option", { value: platform + "\n" + h }, h || platform)))));
      if ([...account.options].some(o => o.value === keep)) account.value = keep;
    }
    const bad = (field, msg) => { error.textContent = msg; error.hidden = false; [link, text, date, time].forEach(f => f.removeAttribute("aria-invalid")); field.setAttribute("aria-invalid", "true"); field.focus(); };
    const field = (label, control, hint, hintId) => el("div", { class: "cdm-field" }, el("label", { class: "flabel", htmlFor: control.id }, label), control, hint ? el("p", { class: "hintline", id: hintId }, hint) : null);
    const d = el("dialog", { class: "ask cdm-dialog cdm-dialog-small", "aria-labelledby": "cdm-live-title" },
      el("form", { class: "ask-pad", noValidate: true, on: { submit: save } },
        el("header", { class: "cdm-dialog-head" }, el("h2", { id: "cdm-live-title", class: "sheet-title" }, "Add a live post"),
          el("p", { class: "hintline" }, "For a post you published yourself. It goes into Queue as posted, then you set up Comment to DM.")),
        el("div", { class: "cdm-dialog-body" },
          field("Post link", link, "In the app, open the post, then Share, then Copy link.", "cdm-live-hint"), field("Account", account),
          field("First line of the caption", text, "So you can find the post, and match its comments.", "cdm-live-text-hint"), el("div", { class: "cdm-when" }, field("Posted on", date), field("Time (optional)", time))), error,
        el("div", { class: "ask-actions" }, el("button", { type: "button", class: "ghost", on: { click: () => d.close() } }, "Cancel"), el("button", { type: "submit", class: "btn" }, "Add post"))));
    function save(e) {
      e.preventDefault();
      const url = livePostLink(link.value), [platform, handle] = account.value.split("\n"), words = preserveText(text.value).trim();
      if (!link.value.trim()) return bad(link, "Paste the link of the post.");
      if (!url) return bad(link, "This is not an Instagram or Facebook post. Open the post and copy its link.");
      const same = u => String(u || "").replace(/\/(?:reel|tv)\//, "/p/"); // Instagram opens a reel under both addresses
      const twin = posts.find(p => same(p.live_url) === same(url));
      if (twin) { d.close(); toast("This post is already in your Queue"); return openDialog(twin.id, $("cdm-live-btn")); }
      if (!hasVisible(words)) return bad(text, "Write the first line of the caption.");
      if (!validDate(date.value) || date.value > today) return bad(date, "Pick the day it was posted. It cannot be in the future.");
      if (postDueMs({ date: date.value, time: time.value, timezone: "Asia/Karachi" }) > Date.now()) return bad(time, time.value ? "Pick a time that has already passed." : "Add the time it was posted.");
      if (posts.length >= 5000) return bad(link, "The Queue is full at 5,000 posts. Delete some old posts first.");
      const post = { id: uid(), order: nextOrder(), platform, account: handle, date: date.value, time: time.value, status: "posted", text: words, media: "", live_url: url, comment: "", recycle: 0,
        workspace_id: null, workspace_name: "", server_id: null, post_type: /\/reels?\//.test(url) ? "reel" : "post", timezone: "Asia/Karachi",
        history: [], variants: {}, result_reach: 0, result_saves: 0, result_clicks: 0 };
      addHistory(post, "Added a live post");
      posts.push(post);
      if (!store.set("sm-posts", posts)) { posts.pop(); return bad(link, "There is no space left in this browser, so the post was not added."); }
      d.close(); renderPosts(); renderDash(); toast("Post added to your Queue as posted"); openDialog(post.id);
    }
    fillAccounts();
    d.addEventListener("click", e => { if (e.target === d && !link.value && !text.value) d.close(); });
    d.addEventListener("close", () => { d.remove(); if (document.activeElement === document.body) $("cdm-live-btn")?.focus(); });
    document.body.append(d);
    d.showModal(); link.focus();
  }
  $("q-chips")?.after(el("div", { class: "cdm-live-row" }, el("p", { class: "hintline" }, "Posted straight in the Instagram or Facebook app?"),
    el("button", { type: "button", class: "plain", id: "cdm-live-btn", on: { click: openLive } }, "Add a live post")));

  P.add({
    key: "dm",
    read() {
      const r = composer.raw();
      r.link = safeUrl(r.link) || r.link; // "shop.com/guide" is saved with its https://
      if (r.on) return r;
      return had && typeof editId !== "undefined" && editId ? { ...r, on: false } : null;
    },
    write(value) { had = !!value; composer.set(value); if (value) composer.paintPages(); },
    check: platforms => platforms.some(works) ? composer.check() : "",
    badge,
    menu: post => works(post.platform) ? [["Comment to DM", ACTION]] : []
  });

  /* app.js has already drawn the page by now: bring back the saved draft and draw the badges. */
  try { const d = JSON.parse(localStorage.getItem("sm-composer-draft-v2") || "null"); if (d && d.dm && !editId) { had = false; composer.set(P.cleanDm(d.dm)); } } catch {}
  if ($("posts")?.children.length) renderPosts();
})();
