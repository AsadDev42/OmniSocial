/* Extra parts of a post that live in their own files (Comment to DM, photos and videos).
   app.js keeps, saves and restores these values; each part draws its own controls.

   A part: { key, read(), write(value|null), check?(platforms) -> "" or an error, badge?(post) -> html,
             media?(post) -> html, menu?(post) -> [[label, action]] }
   key is the field on the post: post.dm or post.files. Menu clicks arrive as a "omni-post-part" event. */
(() => {
  "use strict";
  const parts = [];
  const line = (v, n) => typeof v === "string" ? v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u202A-\u202E\u2066-\u2069]/g, "").trim().slice(0, n) : "";
  const webLink = v => {
    try { const u = new URL(line(v, 500)); return /^https?:$/.test(u.protocol) && !u.username && !u.password ? u.href.slice(0, 500) : ""; }
    catch { return ""; }
  };

  /* Comment to DM: a person comments, and gets one message with the link.
     { on, match: "any"|"word", words: "GUIDE, LINK", message, link, reply, siteId } */
  const DM_PLATFORMS = ["Instagram", "Facebook Page"]; // the only two where Meta lets an app message a commenter
  const wordList = v => [...new Set(String(v || "").split(/[,\n]/).map(w => w.trim()).filter(Boolean).map(w => w.slice(0, 40)))].slice(0, 10);
  /* Up to 5 public answers, one on each line. The server picks one by chance for each comment. */
  const replyList = v => [...new Set((Array.isArray(v) ? v.join("\n") : String(v || "")).split(/\r?\n/).map(t => line(t, 300)).filter(Boolean))].slice(0, 5);
  function cleanDm(v) {
    if (typeof v === "string") { try { v = JSON.parse(v); } catch { return null; } }
    if (!v || typeof v !== "object" || Array.isArray(v)) return null;
    const rule = { on: v.on !== false, match: v.match === "any" ? "any" : "word", words: wordList(v.words).join(", "),
      message: line(v.message, 900), link: webLink(v.link), reply: replyList(v.reply).join("\n"), siteId: line(v.siteId, 80) };
    return rule.message || rule.link ? rule : null;
  }
  const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;
  /* Whole words only, any case: "guide" matches "GUIDE please!", not "guidelines". */
  function matches(rule, text) {
    const r = cleanDm(rule), t = String(text || "").normalize("NFC");
    if (!r || !r.on || !t.trim()) return "";
    if (r.match === "any") return "any";
    return wordList(r.words).find(w => hasWord(t, w)) || "";
  }
  /* The same rule as containsWholeWord on the server. Languages written without spaces use the browser's own word breaks. */
  function hasWord(text, word) {
    const clean = v => String(v || "").normalize("NFC").replace(/[\uFE00-\uFE0F\u20E3]+/g, " "), t = clean(text), w = clean(word).trim();
    if (!w) return false;
    const edge = "[^\\p{L}\\p{N}\\p{M}]", literal = w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp("(?:^|" + edge + ")" + literal + "(?:$|" + edge + ")", "iu").test(t)) return true;
    if (!UNSPACED.test(w) || !Intl.Segmenter) return false;
    const edges = new Set([t.length]);
    for (const part of new Intl.Segmenter(undefined, { granularity: "word" }).segment(t)) edges.add(part.index);
    for (const at of t.matchAll(new RegExp(literal, "giu"))) if (edges.has(at.index) && edges.has(at.index + at[0].length)) return true;
    return false;
  }
  /* The message exactly as the person receives it. {{username}} is the name both here and on the server. */
  function dmText(rule, username) {
    const r = cleanDm(rule); if (!r) return "";
    const who = line(username, 80).replace(/^@+/, "");
    const body = r.message.replace(/\{\{\s*username\s*\}\}/gi, who ? (/\s/.test(who) ? who : "@" + who) : "there");
    return r.link && !body.includes(r.link) ? (body ? body + "\n\n" : "") + r.link : body;
  }

  /* Photos and videos: only their description is kept on the post. The files are in IndexedDB. */
  function cleanFiles(v) {
    if (typeof v === "string") { try { v = JSON.parse(v); } catch { return []; } }
    const num = n => Number.isFinite(+n) && +n > 0 ? Math.round(+n) : 0;
    return (Array.isArray(v) ? v : []).filter(f => f && typeof f === "object" && /^[A-Za-z0-9_-]{6,80}$/.test(f.id || "")).slice(0, 10)
      .map(f => ({ id: f.id, name: line(f.name, 160) || "File", kind: f.kind === "video" ? "video" : "image", mime: line(f.mime, 80), size: num(f.size), w: num(f.w), h: num(f.h), ...(line(f.alt, 1000) ? { alt: line(f.alt, 1000) } : {}) }));
  }

  const each = (fn, fallback) => parts.map(p => { try { return fn(p); } catch (e) { console.error("Post part " + p.key, e); return fallback; } });
  window.OmniPostParts = {
    add(part) { parts.push(part); window.dispatchEvent(new CustomEvent("omni-post-parts-changed")); },
    DM_PLATFORMS, cleanDm, matches, dmText, wordList, replyList, cleanFiles,
    /* what app.js calls */
    clean: x => { const dm = cleanDm(x.dm), files = cleanFiles(x.files); return { ...(dm ? { dm } : {}), ...(files.length ? { files } : {}) }; },
    read: () => Object.fromEntries(each(p => [p.key, p.read() || null], ["", null]).filter(e => e[0])),
    write: source => { each(p => p.write((source && source[p.key]) || null)); },
    check: platforms => each(p => p.check ? p.check(platforms) : "", "").find(Boolean) || "",
    filled: source => ["dm", "files"].some(k => { const v = source && source[k]; return Array.isArray(v) ? v.length : !!v; }),
    badges: post => each(p => p.badge ? p.badge(post) : "", "").join(""),
    media: post => each(p => p.media ? p.media(post) : "", "").join(""),
    /* One small picture for a post: its first photo or video, otherwise its platform on a light tint. size: "s" 40, "" 56, "l" 72. */
    tile(post, size) {
      const pic = each(p => p.tile ? p.tile(post) : "", "").find(Boolean) || "", name = String(post.platform || "").split(",")[0].trim();
      return `<span class="v-thumb ${size || ""}${pic ? "" : " no-pic"}" aria-hidden="true"${pic ? "" : ` data-dyn="--v-p:${esc(platColor(name))}"`}>${pic || platIcon(name)}</span>`;
    },
    menu: post => each(p => p.menu ? p.menu(post) : [], []).flat()
  };
  document.addEventListener("click", e => {
    const b = e.target instanceof Element && e.target.closest("[data-post-part]");
    if (b) window.dispatchEvent(new CustomEvent("omni-post-part", { detail: { action: b.dataset.postPart, id: Number(b.dataset.postRef), button: b } }));
  });
})();
