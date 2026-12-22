/* Comment to DM: the Comments page side, who commented and the DM ready for them.
   Nothing is sent from here. The owner sends the message on the platform and then marks it. */
(() => {
  "use strict";
  const parts = window.OmniPostParts;
  if (!parts || typeof inbox === "undefined") return;
  const DAYS = 7; // Meta allows a private reply for 7 days after the comment
  const filter = { waiting: false, post: 0 };
  let overviewOpen = false, overviewDrawn = "";

  const fold = v => searchFold(String(v || "")).replace(/\s+/g, " ").trim();
  const who = v => fold(v).replace(/^@+/, "");
  const dayGap = ds => Math.round((Date.parse(karachiDate() + "T00:00:00Z") - Date.parse(ds + "T00:00:00Z")) / 864e5);
  const isComment = x => x.kind === "comment" && parts.DM_PLATFORMS.includes(x.platform);
  /* A name with a space is not a username, so it is written without the @. */
  const message = (rule, sender) => {
    const name = String(sender || "").trim().replace(/^@+/, ""), text = parts.dmText(rule, sender);
    return /\s/.test(name) ? text.split("@" + name).join(name) : text;
  };

  /* Posts that have a rule, ready to be compared with a comment. */
  function rulePosts() {
    return posts.filter(p => p.dm && parts.DM_PLATFORMS.includes(p.platform)).map(p => ({ post: p, rule: parts.cleanDm(p.dm), account: who(p.account), text: fold(effectiveVariant(p)) }))
      .filter(r => r.rule)
      .sort((a, b) => b.rule.on - a.rule.on || (b.post.status === "posted") - (a.post.status === "posted") || String(b.post.date || "").localeCompare(String(a.post.date || "")));
  }
  const sameAccount = (x, r) => { const a = who(x.account); return !a || !r.account || a === r.account; };
  /* The post picked by the owner wins. An older comment has only the first words of the post, so those are compared. */
  function ruleFor(x, rules) {
    if (x.post_id) {
      const own = rules.find(r => r.post.id === x.post_id);
      if (own) return own.post.platform === x.platform ? own : null;
      if (posts.some(p => p.id === x.post_id)) return null;
    }
    const words = fold(x.post).replace(/(?:…|\.\.\.)$/, "").trim();
    if (!words) return null;
    return rules.find(r => r.post.platform === x.platform && sameAccount(x, r)
      && (r.text === words || (words.length >= 8 && r.text.startsWith(words)) || (r.text.length >= 8 && words.startsWith(r.text)))) || null;
  }

  /* state: waiting, closed (window over), done, covered (same person already got it), again (a newer comment is
     waiting), aside (the owner closed the comment), suggest (the word fits a post this comment is not linked to) */
  function build() {
    const rules = rulePosts(), byRow = new Map(), byPost = new Map(rules.map(r => [r.post.id, { ...r, people: new Map() }]));
    if (rules.length) inbox.filter(isComment).forEach(x => {
      const r = ruleFor(x, rules);
      if (!r) {
        if (x.dm_sent) byRow.set(x.id, { state: "done", row: x });
        else if (!x.post && !x.post_id) {
          const fits = rules.find(o => o.rule.match === "word" && o.post.platform === x.platform && sameAccount(x, o) && parts.matches(o.rule, x.message));
          if (fits) byRow.set(x.id, { state: "suggest", row: x, post: fits.post, rule: fits.rule, word: parts.matches(fits.rule, x.message) });
        }
        return;
      }
      const word = parts.matches(r.rule, x.message);
      if (!word && !x.dm_sent) return;
      const people = byPost.get(r.post.id).people, key = who(x.sender) || "row:" + x.id;
      const info = { row: x, post: r.post, rule: r.rule, word };
      byRow.set(x.id, info);
      if (!people.has(key)) people.set(key, []);
      people.get(key).push(info);
    });
    else inbox.forEach(x => { if (x.dm_sent && isComment(x)) byRow.set(x.id, { state: "done", row: x }); });
    byPost.forEach(p => {
      p.asked = p.done = p.waiting = p.late = p.aside = 0;
      p.people.forEach(list => {
        p.asked++;
        const sent = list.find(i => i.row.dm_sent);
        const open = list.filter(i => i.row.status !== "closed").sort((a, b) => String(b.row.received_at || "").localeCompare(String(a.row.received_at || "")));
        const first = sent ? null : open[0];
        list.forEach(i => {
          i.age = dayGap(i.row.received_at || karachiDate());
          if (i.row.dm_sent) i.state = "done";
          else if (sent) { i.state = "covered"; i.other = sent.row; }
          else if (i.age > DAYS) i.state = "closed";
          else if (i.row.status === "closed") i.state = "aside";
          else if (i !== first) { i.state = "again"; i.other = first.row; }
          else i.state = "waiting";
        });
        if (sent) p.done++;
        else if (list.some(i => i.state === "waiting")) p.waiting++;
        else if (list.some(i => i.state === "aside")) p.aside++;
        else p.late++;
      });
    });
    return { byRow, posts: [...byPost.values()], waiting: [...byRow.values()].filter(i => i.state === "waiting").length };
  }

  const TAGS = { waiting: "Wants the DM", closed: "DM window closed", covered: "Already got the DM", again: "Asked again" };
  const tag = i => {
    const text = !i ? "" : i.state === "done" ? "DM sent " + inboxWhen(i.row.dm_sent) : TAGS[i.state] || "";
    return text ? `<span class="dm-tag" data-state="${i.state}">${esc(text)}</span>` : "";
  };

  const btn = (act, id, text, cls) => `<button type="button" class="${cls}" data-dm-act="${act}" data-dm-id="${numId(id)}">${esc(text)}</button>`;
  function card(i, all) {
    if (!i) return "";
    const x = i.row, id = x.id, site = siteName(x.platform), name = String(x.sender || "").trim();
    const wrote = i.word === "any" ? "Any comment on this post gets it" : i.word ? "Wrote “" + i.word + "”" : "";
    const next = [...all.byRow.values()].find(o => o.state === "waiting" && o.row.id !== id);
    const nextBtn = filter.waiting && next ? btn("goto", next.row.id, "Next: " + (next.row.sender || "Unknown sender"), "ghost small") : "";
    const edit = i.post ? `<button type="button" class="plain small" data-post-part="comment-dm" data-post-ref="${numId(i.post.id)}">Edit the rule</button>` : "";
    const wrap = (title, note, body, acts, foot) => `<section class="dm-card" data-state="${i.state}" aria-label="Comment to DM">
      <div class="dm-card-head"><b>${esc(title)}</b>${note ? `<span>${esc(note)}</span>` : ""}</div>${body || ""}
      <div class="dm-card-acts">${acts}</div>${foot ? `<p class="hintline">${esc(foot)}</p>` : ""}</section>`;
    const preview = i.rule ? `<p class="dm-card-text">${esc(message(i.rule, x.sender))}</p>` : "";
    if (i.state === "suggest") return wrap("“" + i.word + "” is a Comment to DM word", "", `<p class="dm-card-note">Your post “${esc(sliceChars(postTitle(i.post), 80))}” answers this word with a DM. Is this comment on that post?</p>`,
      btn("link", id, "Yes, link it", "btn small") + btn("pick", id, "Choose another post", "ghost small"));
    if (i.state === "done") return wrap("DM sent " + inboxWhen(x.dm_sent), "Marked by you", "",
      nextBtn + btn("undo", id, "Not sent yet", "ghost small") + (i.rule ? btn("copy", id, "Copy DM", "plain small") : ""));
    if (i.state === "covered") return wrap((name || "This person") + " already got this DM", "Marked " + inboxWhen(i.other.dm_sent), `<p class="dm-card-note">They commented again on the same post, so there is nothing more to send.</p>`,
      nextBtn + btn("goto", i.other.id, "Open that comment", "ghost small"));
    if (i.state === "again") return wrap((name || "This person") + " asked again", "", `<p class="dm-card-note">The DM is ready on their newest comment, so you send it once.</p>`,
      btn("goto", i.other.id, "Open that comment", "ghost small"));
    if (i.state === "closed") return wrap("The private reply window has closed", plural(i.age, "day", "days") + " old", `<p class="dm-card-note">${esc(site)} allows a private reply for ${DAYS} days after a comment. Ask them here to message you first, then send it.</p>`,
      btn("ask", id, "Write that public reply", "ghost small") + btn("copy", id, "Copy DM", "ghost small") + btn("sent", id, "I sent it in time", "plain small"));
    const left = DAYS - i.age;
    return wrap("Asked for the DM", [wrote, left > 0 ? plural(left, "day", "days") + " left to send it" : "Last day to send it"].filter(Boolean).join(" · "), preview,
      btn("open", id, "Copy DM and open " + site, "btn small") + btn("sent", id, "Mark DM sent", "ghost small") + btn("copy", id, "Copy DM", "plain small")
        + (i.rule.reply ? btn("public", id, "Use the public reply", "plain small") : "") + edit,
      "Paste and send it on " + site + ", then mark it here.");
  }

  /* The filter button and the overview above the list. */
  function paintFilter(all) {
    const bar = document.querySelector("#s-comments .inbox-list-toolbar"), before = document.querySelector("#s-comments .inbox-list-toolbar [data-act='markAllSeen']");
    if (!bar || !before) return;
    let b = document.getElementById("cm-dm-filter");
    if (!b) {
      before.insertAdjacentHTML("beforebegin", '<button type="button" class="ghost small dm-filter" id="cm-dm-filter" data-dm-act="filter">Waiting for a DM <span class="n"></span></button>');
      b = document.getElementById("cm-dm-filter");
    }
    b.setAttribute("aria-pressed", String(filter.waiting));
    b.querySelector(".n").textContent = String(all.waiting);
    const p = filter.post && posts.find(o => o.id === filter.post);
    let chip = document.getElementById("cm-dm-post");
    if (!p) { chip?.remove(); return; }
    if (!chip) { bar.insertAdjacentHTML("beforeend", '<button type="button" class="ghost small dm-filter dm-post-chip" id="cm-dm-post" data-dm-act="post" data-dm-id="0" aria-pressed="true"></button>'); chip = document.getElementById("cm-dm-post"); }
    chip.textContent = "Post: " + sliceChars(postTitle(p), 32);
    chip.title = "Show comments from every post";
    chip.setAttribute("aria-label", "Only comments on " + postTitle(p) + ". Press to show every post");
  }
  function overviewHTML(all) {
    const on = all.posts.filter(p => p.rule.on).length, rows = all.posts.filter(p => p.rule.on || p.asked);
    if (!rows.length) return `<div class="dm-over dm-over-empty"><p><b>Comment to DM</b> People comment a word on your Instagram or Facebook post, and their DM waits here for you. Turn it on while you write a post, or on a post in Queue.</p>
      <div class="dm-card-acts"><button type="button" class="ghost small" data-dm-act="write">Write a post</button><button type="button" class="ghost small" data-dm-act="queue">Queue</button></div></div>`;
    const count = (n, text) => `<span class="dm-n"><b>${n}</b> ${text}</span>`;
    return `<details class="dm-over"${overviewOpen ? " open" : ""}><summary><b>Comment to DM</b> <span>${plural(on, "post", "posts")} on, ${all.waiting} waiting</span></summary>
      <ul>${rows.map(p => `<li>${platChip(p.post.platform)}<div class="dm-over-main"><b>${esc(postTitle(p.post) || "Untitled post")}</b>
        <span class="dm-over-sub">${p.rule.on ? (p.rule.match === "any" ? "Any comment" : "Word: " + esc(p.rule.words)) : "Turned off"}</span></div>
        <div class="dm-over-counts">${count(p.asked, "asked")}${count(p.done, "sent")}${count(p.waiting, "waiting")}${p.aside ? count(p.aside, "set aside") : ""}${p.late ? count(p.late, "too late") : ""}</div>
        <div class="dm-over-acts"><button type="button" class="ghost small" data-dm-act="post" data-dm-id="${numId(p.post.id)}" aria-label="Show comments on ${esc(postTitle(p.post))}">Show comments</button><button type="button" class="ghost small" data-post-part="comment-dm" data-post-ref="${numId(p.post.id)}" aria-label="Edit the rule of ${esc(postTitle(p.post))}">Edit rule</button></div></li>`).join("")}</ul></details>`;
  }
  function paintOverview(all) {
    const rail = document.getElementById("cm-rail"); if (!rail) return;
    let box = document.getElementById("cm-dm");
    if (!box) { box = document.createElement("div"); box.id = "cm-dm"; rail.after(box); }
    const html = overviewHTML(all);
    if (overviewDrawn === html && box.firstChild) return;
    /* Draw again only when something changed, and give the focus back to the button that had it. */
    const a = box.contains(document.activeElement) ? document.activeElement : null, label = a && (a.getAttribute("aria-label") || a.textContent);
    box.innerHTML = html; overviewDrawn = html;
    if (label) [...box.querySelectorAll("button,summary")].find(b => (b.getAttribute("aria-label") || b.textContent) === label)?.focus({ preventScroll: true });
  }

  function save(x, change, text) {
    const before = { dm_sent: x.dm_sent, status: x.status }, put = v => { if (v.dm_sent) x.dm_sent = v.dm_sent; else delete x.dm_sent; x.status = v.status; };
    put({ ...before, ...change });
    if (!store.set("sm-inbox", inbox)) { put(before); return; }
    inboxOpen.comment = x.id; renderInbox(); renderNavCounts();
    document.querySelector("#inbox-detail-comment .dm-card-acts button")?.focus({ preventScroll: true });
    toast(text, () => { if (!inbox.includes(x)) return; put(before); if (store.set("sm-inbox", inbox)) { renderInbox(); renderNavCounts(); } });
  }
  function fillReply(text) {
    const ta = document.getElementById("chat-reply-comment"); if (!ta) return;
    const before = ta.value;
    setInboxDraftText("comment", text);
    setInboxState("comment", "In the reply box. Check it, then save and copy it.", before.trim() && before !== text ? () => setInboxDraftText("comment", before) : null);
    ta.scrollIntoView({ block: "nearest" });
  }
  const publicText = i => message({ ...i.rule, message: i.rule.reply, link: "" }, i.row.sender);

  document.addEventListener("click", e => {
    const b = e.target instanceof Element && e.target.closest("[data-dm-act]"); if (!b) return;
    const act = b.dataset.dmAct, id = Number(b.dataset.dmId) || 0;
    if (act === "write") return openSection("composer");
    if (act === "waiting") { openSection("comments"); clearInboxFilters("comment"); filter.waiting = true; filter.post = id; renderInbox(); return document.getElementById("cm-dm-filter")?.focus({ preventScroll: true }); }
    if (act === "queue") return openSection("queue");
    if (act === "filter" || act === "post") {
      const on = act === "filter" ? !filter.waiting : filter.waiting;
      if (act === "post") { resetInboxFilters("comment"); if (id) inboxPlat.comment = ""; filter.post = id; }
      else filter.waiting = on;
      renderInbox();
      if (act === "post" && id) document.getElementById("inbox-workspace-comment")?.scrollIntoView({ block: "nearest" });
      if (!b.isConnected) document.getElementById("cm-search")?.focus({ preventScroll: true });
      return;
    }
    const x = inbox.find(y => y.id === id); if (!x) return;
    const all = build(), i = all.byRow.get(id), site = siteName(x.platform);
    if (act === "goto") return openInboxChat(id, "comment");
    if (act === "undo") return save(x, { dm_sent: "" }, "Marked as not sent yet");
    if (act === "sent") return save(x, { dm_sent: karachiDate(), status: x.status === "new" ? "read" : x.status }, "Marked as sent by you");
    if (act === "pick") return pickInboxPost(id);
    if (!i) return;
    if (act === "link") return setInboxPost(id, i.post.id);
    if (act === "copy") return copyText(message(i.rule, x.sender), "DM copied");
    if (act === "public") return fillReply(publicText(i));
    if (act === "ask") return fillReply("Hi " + (String(x.sender || "").trim() || "there") + ", please send us a message and we will share it with you there.");
    if (act === "open") {
      const handle = /^@?([A-Za-z0-9._]{1,30})$/.exec(String(x.sender || "").trim());
      const url = x.platform === "Instagram" && handle ? "https://www.instagram.com/" + handle[1] + "/" : inboxLink(x.platform, "dm");
      copyAndOpen(message(i.rule, x.sender), url, "DM copied. Send it on " + site + ", then mark it here.");
    }
  });
  document.addEventListener("toggle", e => { if (e.target.matches?.("#cm-dm details")) overviewOpen = e.target.open; }, true);
  /* A rule may have been changed in a dialog that was opened from here. */
  document.addEventListener("close", () => { if (document.querySelector("#s-comments.active")) setTimeout(renderInbox, 0); }, true);

  /* The Queue asks for every post it draws, so the comments are read once for each time it draws. */
  let drawn = null;
  const now = () => { if (!drawn) { drawn = build(); queueMicrotask(() => { drawn = null; }); } return drawn; };
  window.OmniCommentDmInbox = {
    waiting: id => now().posts.find(p => p.post.id === id)?.waiting || 0,
    asked: (ids, from, to) => now().posts.filter(p => ids.has(p.post.id)).reduce((n, p) => n
      + [...p.people.values()].filter(list => list.some(i => (!from || i.row.received_at >= from) && i.row.received_at <= to)).length, 0),
    setFilter(on) { filter.waiting = !!on; filter.post = 0; },
    publicReply(x) { const i = build().byRow.get(x.id); return i && i.rule && i.rule.reply && i.word ? { text: publicText(i), from: "the public reply of this post's Comment to DM" } : null; },
    /* Read once for each time the page is drawn. */
    scan() {
      const all = build(), rules = filter.post ? rulePosts() : null;
      if (filter.post && !rules.some(r => r.post.id === filter.post)) filter.post = 0;
      return {
        on: filter.waiting || !!filter.post, key: filter.waiting + ":" + filter.post,
        empty: filter.waiting ? "Nobody is waiting for a DM." : "No comments on this post yet.",
        keep: x => (!filter.waiting || all.byRow.get(x.id)?.state === "waiting") && (!filter.post || x.post_id === filter.post || ruleFor(x, rules)?.post.id === filter.post),
        tag: x => tag(all.byRow.get(x.id)), card: x => card(all.byRow.get(x.id), all),
        paint() { paintFilter(all); paintOverview(all); }
      };
    }
  };
  if (document.querySelector("#s-comments.active")) renderInbox();
  else if (document.querySelector("#s-queue.active")) renderPosts();
})();
