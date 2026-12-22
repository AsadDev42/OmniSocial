/* On-demand read-only public YouTube comments. The Manual Inbox store is not touched. */
(() => {
  "use strict";
  const inboxViewEl = document.getElementById("s-comments");
  const desk = document.getElementById("comments-sources");
  if (!inboxViewEl || !desk) return;
  const details = document.createElement("details");
  details.className = "yt-comments";
  details.innerHTML = `
    <summary>Public YouTube video comments</summary>
    <p class="hintline">Load public top-level comments for a video allowed by your server. Reply counts may be shown, but replies aren't loaded. Press Add to the list to keep one. Nothing can be sent from here.</p>
    <p id="yt-comments-access" class="hintline" hidden><span></span> <a href="#settings">Open Settings</a></p>
    <form id="yt-comments-form" hidden>
      <div><label for="yt-comments-video" class="flabel">YouTube video link or ID</label><input id="yt-comments-video" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="500" required></div>
      <button type="submit" class="ghost">Load YouTube comments</button>
    </form>
    <p id="yt-comments-status" class="hintline" role="status" aria-live="polite"></p>
    <div id="yt-comments-results" hidden>
      <a target="_blank" rel="noopener noreferrer">Open original video on YouTube</a>
      <ol aria-label="Public top-level YouTube comments"></ol>
    </div>`;
  desk.append(details);
  const form = details.querySelector("form"), input = form.querySelector("input");
  const button = form.querySelector("button"), access = details.querySelector("#yt-comments-access");
  const status = details.querySelector("#yt-comments-status"), results = details.querySelector("#yt-comments-results");
  const sourceLink = results.querySelector("a"), list = results.querySelector("ol");
  const videoId = /^[A-Za-z0-9_-]{11}$/;
  const source = "youtube_data_api", scope = "public_top_level_video_comments";
  let ticket = null, renderedScope = null;

  function inInbox() {
    return currentSection === "comments" && inboxViewEl.classList.contains("active");
  }
  function ownerScope() {
    if (!backend?.token || !backend.url || !backend.email || manualInboxBlock() ||
        localOwnerScope() !== backend.url + "|" + backend.email) return null;
    // Kept in memory only. Never put a token or workspace ID into this request URL.
    return JSON.stringify([personalSyncScope(), authEpoch, workspaceId]);
  }
  function videoFrom(raw) {
    const str = raw.trim();
    if (videoId.test(str)) return str;
    let url;
    try { url = new URL(str); } catch { return ""; }
    if (url.protocol !== "https:" || url.username || url.password || url.port) return "";
    let id = "";
    if (url.hostname === "youtu.be") id = /^\/([A-Za-z0-9_-]{11})\/?$/.exec(url.pathname)?.[1] || "";
    else if (["youtube.com", "www.youtube.com", "m.youtube.com"].includes(url.hostname)) {
      if (url.pathname === "/watch" && url.searchParams.getAll("v").length === 1) id = url.searchParams.get("v") || "";
      else id = /^\/shorts\/([A-Za-z0-9_-]{11})\/?$/.exec(url.pathname)?.[1] || "";
    }
    return videoId.test(id) ? id : "";
  }
  function clearResult() {
    ticket = null;
    renderedScope = null;
    results.hidden = true;
    list.replaceChildren();
    sourceLink.removeAttribute("href");
    button.disabled = false;
    status.textContent = "";
  }
  function paint() {
    const scoped = ownerScope();
    form.hidden = !scoped;
    access.hidden = !!scoped;
    access.querySelector("a").hidden = !backend?.token;
    access.querySelector("span").textContent = backend?.token
      ? "First confirm in Settings that the data in this browser is yours."
      : "Sign in to your OmniSocial server to look up public YouTube comments. Your server must enable this source.";
  }
  function reset() {
    clearResult();
    input.value = "";
    input.removeAttribute("aria-invalid");
    details.open = false;
    paint();
  }
  function reconcile() {
    const active = inInbox();
    details.hidden = !active;
    const current = ownerScope();
    if (!active || (ticket && ticket.context !== current) || (renderedScope && renderedScope !== current)) reset();
    else paint();
  }
  new MutationObserver(reconcile).observe(inboxViewEl, {
    attributes: true, attributeFilter: ["class", "data-inbox-view"]
  });
  details.addEventListener("toggle", () => { if (details.open) paint(); else clearResult(); });
  input.addEventListener("input", () => {
    input.removeAttribute("aria-invalid");
    clearResult();
  });
  window.addEventListener("storage", event => {
    if (event.key===null || ["sm-backend", "sm-local-owner", "sm-workspace-id"].includes(event.key)) reset();
  });
  window.addEventListener("pagehide", reset);
  window.addEventListener("pageshow", reconcile);
  window.OmniYouTubeComments = { reset };

  const canonical = id => "https://www.youtube.com/watch?v=" + id;
  function iso(value) {
    return typeof value === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value)
      && Number.isFinite(Date.parse(value));
  }
  function validData(data, id) {
    if (!data || data.source !== source || data.scope !== scope || data.video_id !== id ||
        data.video_url !== canonical(id) || !iso(data.fetched_at) || typeof data.more_available !== "boolean" ||
        !Array.isArray(data.comments) || data.comments.length > 25) return false;
    const ids = new Set();
    return data.comments.every(row => {
      if (!row || typeof row.id !== "string" || !/^[A-Za-z0-9_.-]{1,256}$/.test(row.id) || ids.has(row.id) ||
          typeof row.author !== "string" || row.author.length > 1000 ||
          typeof row.text !== "string" || row.text.length > 20000 || !iso(row.published_at) ||
          !Number.isSafeInteger(row.reply_count) || row.reply_count < 0) return false;
      ids.add(row.id);
      return true;
    });
  }
  function utc(value) { return new Date(value).toISOString().replace("T", " ").slice(0, 19) + " UTC"; }
  function render(data, current) {
    const body = document.createDocumentFragment();
    const own = posts.find(p => p.platform === "YouTube" && p.live_url && videoFrom(p.live_url) === data.video_id);
    for (const row of data.comments) {
      const li = document.createElement("li"), author = document.createElement("strong"), text = document.createElement("p");
      const fact = document.createElement("p"), time = document.createElement("time");
      author.dir = text.dir = "auto";
      author.textContent = row.author || "Author not available";
      text.textContent = row.text;
      time.dateTime = row.published_at;
      time.textContent = utc(row.published_at);
      fact.className = "meta-text";
      fact.append(time, " · " + row.reply_count.toLocaleString("en-US") + (row.reply_count === 1 ? " reply" : " replies"));
      li.append(author, fact, text);
      if (typeof window.keepCommentButton === "function" && row.text) li.append(window.keepCommentButton({ platform: "YouTube",
        sender: row.author || "", message: row.text, post: own ? postTitle(own) : "YouTube video " + data.video_id, post_id: own?.id, at: row.published_at }));
      body.append(li);
    }
    list.replaceChildren(body);
    sourceLink.href = canonical(data.video_id);
    renderedScope = current.context;
    results.hidden = false;
    const n = data.comments.length;
    status.textContent = (n ? `${n} public top-level ${n === 1 ? "comment" : "comments"}` : "No public top-level comments returned")
      + " · YouTube Data API · Loaded " + utc(data.fetched_at) + "."
      + (data.more_available ? " More comments may be available on YouTube." : "");
  }

  const errors = {
    youtube_comments_unavailable: "Your server has not enabled public YouTube comments. Ask its owner to configure the YouTube read connector.",
    youtube_comments_forbidden: "Public YouTube reads are available only to the owner configured on this server.",
    youtube_video_id_required: "Check the YouTube video link or 11-character video ID.",
    youtube_video_not_configured: "This video isn't on the server's allowed read list.",
    youtube_video_unavailable: "This video could not be verified as public.",
    youtube_comments_disabled: "Comments are turned off for this video.",
    youtube_comments_setup: "YouTube did not accept the server's read configuration. Ask its owner to check it.",
    youtube_comments_quota: "The server's YouTube quota has been reached. Try again later.",
    youtube_comments_timeout: "YouTube didn't respond in time. Try again.",
    youtube_comments_upstream: "The server could not load YouTube comments. Try again."
  };
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (ticket || !inInbox() || !details.open) return;
    const context = ownerScope(), id = videoFrom(input.value);
    clearResult();
    if (!context) { paint(); return; }
    if (!id) {
      input.setAttribute("aria-invalid", "true");
      status.textContent = "Enter a YouTube watch or Shorts link, a youtu.be link, or its 11-character video ID.";
      input.focus();
      return;
    }
    input.removeAttribute("aria-invalid");
    const current = { context, id, input: input.value };
    ticket = current;
    button.disabled = true;
    status.textContent = "Loading public YouTube comments…";
    const currentRequest = () => ticket === current && current.context === ownerScope() &&
      inInbox() && details.open && current.input === input.value;
    try {
      const data = await beFetch("/api/comments/youtube?video_id=" + id, {
        method: "GET", credentials: "omit", referrerPolicy: "no-referrer", redirect: "error"
      });
      if (!currentRequest()) return;
      if (!validData(data, id)) {
        status.textContent = "The server returned unexpected comment data. Nothing was displayed.";
      } else render(data, current);
      syncIdle();
    } catch (error) {
      if (!currentRequest()) return;
      status.textContent = (Object.hasOwn(errors, error.code) && errors[error.code]) ||
        (error.status === 404 ? "This server doesn't offer public YouTube comments. Ask its owner to update it."
          : error.status === 429 ? "Too many requests. Wait before trying again."
          : error.status === 401 ? "Sign in again in Settings before loading comments."
          : "Could not reach the YouTube comments reader. Check your server in Settings and try again.");
    } finally {
      if (ticket === current) {
        if (!currentRequest()) clearResult();
        ticket = null;
        button.disabled = false;
        paint();
      }
    }
  });
  reconcile();
})();
