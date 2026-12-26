/* Starter workspace.
   Runs before app.js. When this browser has no OmniSocial data yet, it fills every page
   (queue, calendar, inbox, analytics, WhatsApp, contacts, sites ...) with a realistic studio
   workspace so no page opens empty. Nothing is sent anywhere.
   - Only runs when every data store is empty, there is no backend sign-in and it was not
     turned off. ?demo=0 turns it off, ?demo=reset clears it, ?demo=1 forces it on.
   - Every record it writes is listed in "sm-demo", so Settings > Starter data can remove
     exactly those records and leave anything you added yourself. */
(function () {
  "use strict";
  var MANIFEST = "sm-demo", OFF = "sm-demo-off", DAY = 86400000;
  var ls;
  try { ls = window.localStorage; ls.getItem("x"); } catch (e) { return; }

  var get = function (k, d) { try { var v = JSON.parse(ls.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  var put = function (k, v) { try { ls.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };

  /* The app saves the kinds caption, hook and cta as "template", and "hashtags" as "hashtag" */
  var customKind = function (v) { v = String(v); return /^hashtag/.test(v) ? "hashtag" : /^(caption|hook|cta)$/.test(v) ? "template" : v; };

  /* how each key identifies one of its records */
  var ID = {
    "sm-posts": function (x) { return String(x.id); },
    "sm-outreach": function (x) { return String(x.id); },
    "sm-inbox": function (x) { return String(x.id); },
    "sm-competitors": function (x) { return String(x.id); },
    "sm-assignees": function (x) { return String(x.id); },
    "sm-bio": function (x) { return x.name + "|" + x.url; },
    "sm-custom": function (x) { return customKind(x.kind) + "|" + x.name; },
    "sm-media": function (x) { return x.name + "|" + x.url; },
    "sm-stats": function (x) { return [x.date, x.platform, x.account].join("|"); },
    "sm-ai-chats": function (x) { return String(x.id); },
    "sm-wa-local-threads": function (x) { return String(x.id); },
    "sm-wa-saved-replies": function (x) { return String(x.id); },
    "sm-contacts": function (x) { return String(x.id); },
    "sm-campaigns": function (x) { return String(x.id); },
    "sm-sites": function (x) { return String(x.id); },
    "sm-ideas": function (x) { return String(x.id); },
    "sm-signatures": function (x) { return String(x.id); },
    "sm-media-library": function (x) { return String(x.id); },
    "sm-comment-posts": function (x) { return String(x.id); },
    "sm-links": function (x) { return String(x.id); },
    "sm-reviews": function (x) { return String(x.id); }
  };

  /* The words a person would change to make a sample record their own. A record whose words changed is theirs and stays. */
  var txt = function (v) { return String(v == null ? "" : v).replace(/\s+/g, " ").trim(); };
  var WORDS = {
    "sm-posts": function (x) { return txt(x.text); },
    "sm-inbox": function (x) { return txt(x.message); },
    "sm-outreach": function (x) { return txt(x.brand) + "|" + txt(x.website_issue); },
    "sm-competitors": function (x) { return txt(x.name); },
    "sm-assignees": function (x) { return txt(x.name) + "|" + txt(x.email); },
    "sm-contacts": function (x) { return [txt(x.name), txt(x.email), txt(x.phone)].join("|"); },
    "sm-campaigns": function (x) { return [txt(x.name), txt(x.headline), txt(x.copy)].join("|"); },
    "sm-wa-saved-replies": function (x) { return txt(x.body); },
    "sm-ideas": function (x) { return txt(x.title) + "|" + txt(x.notes); },
    "sm-signatures": function (x) { return txt(x.body); },
    "sm-custom": function (x) { return txt(x.content); },
    "sm-comment-posts": function (x) { return (Array.isArray(x.own) ? x.own : []).map(function (o) { return txt(o.text); }).join("|"); },
    "sm-links": function (x) { return txt(x.name) + "|" + txt(x.target); },
    "sm-reviews": function (x) { return txt(x.name) + "|" + txt(x.text); },
    "sm-sites": function (x) {
      return txt(x.name) + "|" + (Array.isArray(x.pages) ? x.pages : []).map(function (p) {
        return txt(p.title) + ":" + (Array.isArray(p.blocks) ? p.blocks : []).map(function (b) { return [txt(b.heading), txt(b.body), txt(b.cta)].join("~"); }).join("^");
      }).join("|");
    }
  };
  var hash = function (t) { var h = 5381; for (var i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0; return h.toString(36); };

  /* Goes through the sample records that are still here. drop(record, key) is asked only for those the user did not rewrite. */
  function eachSample(m, visit) {
    Object.keys(m.ids).forEach(function (k) {
      var list = get(k, null), mine = {}, sig = (m.sig && m.sig[k]) || {};
      if (k === "sm-reviews") list = list && list.items; /* the only list that sits inside an object */
      if (!Array.isArray(list) || !ID[k]) return;
      m.ids[k].forEach(function (i) { mine[k === "sm-custom" ? String(i).replace(/^[^|]*/, customKind) : i] = 1; });
      visit(k, list, function (x) {
        if (!x || typeof x !== "object") return "own";
        var id = ID[k](x);
        if (!mine[id]) return "own";
        return WORDS[k] && sig[id] && sig[id] !== hash(WORDS[k](x)) ? "edited" : "sample";
      });
    });
  }

  function clearReviews(keep, m) {
    var v = get("sm-reviews", null), people = m.ids["sm-contacts"] || [];
    v.items = keep;
    v.places = (Array.isArray(v.places) ? v.places : []).filter(function (p) { return p && !(p.id === "pl-demo" && p.url === DEMO_PLACE); });
    if (v.asked) people.forEach(function (id) { delete v.asked[id]; });
    if (keep.length || v.places.length || Object.keys(v.asked || {}).length || (v.ask && v.ask.text)) put("sm-reviews", v); else ls.removeItem("sm-reviews");
  }
  var DEMO_PLACE = "https://northline.alt/review";
  function clearDemo() {
    var m = get(MANIFEST, null);
    if (!m || !m.ids) return 0;
    var removed = 0;
    eachSample(m, function (k, list, kind) {
      var keep = list.filter(function (x) { return kind(x) !== "sample"; });
      removed += list.length - keep.length;
      if (k === "sm-reviews") return clearReviews(keep, m);
      if (keep.length) put(k, keep); else ls.removeItem(k);
    });
    if (m.brand && ls.getItem("sm-brand") === m.brand) ls.removeItem("sm-brand"); /* a brand the user changed stays */
    /* What the app noted about the sample conversations goes too; notes on the user's own conversations stay */
    var meta = get("sm-wa-thread-meta", null), wa = m.ids["sm-wa-local-threads"] || [];
    if (meta && typeof meta === "object" && !Array.isArray(meta)) {
      Object.keys(meta).forEach(function (k) { if (wa.some(function (id) { return k === id || k.slice(-id.length - 1) === ":" + id; })) delete meta[k]; });
      if (Object.keys(meta).length) put("sm-wa-thread-meta", meta); else ls.removeItem("sm-wa-thread-meta");
    }
    /* Who had which sample item, and the sample lines of the activity list */
    var tm = get("sm-team", null);
    if (tm && typeof tm === "object") {
      var gone = {};
      ["sm-inbox", "sm-outreach", "sm-campaigns", "sm-posts"].forEach(function (k) { (m.ids[k] || []).forEach(function (i) { gone[i] = 1; }); });
      Object.keys(tm.work || {}).forEach(function (p) {
        Object.keys(tm.work[p]).forEach(function (k) { tm.work[p][k] = [].concat(tm.work[p][k]).filter(function (i) { return !gone[i]; }); if (!tm.work[p][k].length) delete tm.work[p][k]; });
        if (!Object.keys(tm.work[p]).length) delete tm.work[p];
      });
      tm.log = (Array.isArray(tm.log) ? tm.log : []).filter(function (x) { return x && !x.s; });
      if (Object.keys(tm.work || {}).length || tm.log.length || (tm.roster || []).length) put("sm-team", tm); else ls.removeItem("sm-team");
    }
    var cm = get("sm-competitors-meta", null);
    if (cm && cm.niche === NICHE) ls.removeItem("sm-competitors-meta");
    ls.removeItem(MANIFEST);
    return removed;
  }
  var NICHE = "Creative & Video Agency";
  /* Two ads, drawn here so that no picture file is needed: a contact sheet of 12 reels, and a month with ideas in it. */
  var poster = function (paper, ink, title, under, cells) {
    try {
      var cv = document.createElement("canvas"), g = cv.getContext("2d"), i, n = cells.cols * cells.rows, gap = 8, w = (480 - 72 - gap * (cells.cols - 1)) / cells.cols, h = (344 - gap * (cells.rows - 1)) / cells.rows;
      cv.width = 480; cv.height = 600;
      g.fillStyle = paper; g.fillRect(0, 0, 480, 600);
      for (i = 0; i < n; i++) {
        var x = 36 + (i % cells.cols) * (w + gap), y = 36 + Math.floor(i / cells.cols) * (h + gap);
        g.fillStyle = cells.tones[(i * 3 + Math.floor(i / cells.cols)) % cells.tones.length]; g.fillRect(x, y, w, h);
        if (cells.play) { g.fillStyle = "rgba(255,255,255,.9)"; g.beginPath(); g.moveTo(x + w / 2 - 7, y + h / 2 - 9); g.lineTo(x + w / 2 + 9, y + h / 2); g.lineTo(x + w / 2 - 7, y + h / 2 + 9); g.fill(); }
      }
      g.fillStyle = ink; g.font = "700 44px Arial, sans-serif"; g.fillText(title[0], 34, 444); g.fillText(title[1], 34, 494);
      g.font = "400 22px Arial, sans-serif"; g.fillText(under, 36, 548);
      return cv.toDataURL("image/jpeg", 0.82);
    } catch (e) { return ""; }
  };
  var picPrice = function () { return poster("#1b1a22", "#ffffff", ["12 reels a month.", "One flat price."], "Northline Studio, 48 hour turnaround", { cols: 6, rows: 2, play: true, tones: ["#c8553d", "#e9b872", "#588b8b", "#8d6b94", "#3f5e8c", "#a3a380", "#d98c5f"] }); };
  var picIdeas = function () { return poster("#f4ecdf", "#23202b", ["30 days of", "post ideas, free."], "Northline Studio content checklist", { cols: 6, rows: 5, play: false, tones: ["#e3d6c1", "#c8553d", "#e3d6c1", "#588b8b", "#e3d6c1", "#e9b872", "#e3d6c1"] }); };

  /* The studio had other names at first. A value moves to the new name only when it is still, letter for letter, what this
     file once wrote into one of its own records. Whatever the person typed or added stays as it is. */
  var MOVED = {
    "Sample Studio": "Northline Studio", "Sample Person": "Adil Rehman", "@sample.studio": "@northline.studio", "@sample.films": "@northline.films", "@sample.cafe": "@northline.cafe",
    "@SampleStudio": "@NorthlineStudio", "@samplestudio": "@northlinestudio", "hira@samplestudio.com": "hira@northline.alt", "usman@samplestudio.com": "usman@northline.alt",
    "Sample Studio is booking video retainers for January. Three slots left.": "Northline Studio is booking video retainers for January. Three slots left.",
    "Follow @sample.studio for daily editing tips.": "Follow @northline.studio for daily editing tips.",
    "Send me a sample reel and your prices.": "Send me one reel and your prices.", "Asked for a sample reel and pricing": "Asked for one reel and pricing",
    "https://example.com/guide": "https://northline.alt/guide", "https://pixel2tech.example.com/review": DEMO_PLACE,
    "front.desk@gulbergdental.example": "front.desk@gulbergdental.alt", "marketing@freshmart.example": "marketing@freshmart.alt", "admin@iqra.example": "admin@iqra.alt",
    "sana@greenleaf.example": "sana@greenleaf.alt", "noor@example.com": "noor@fatima.alt",
    "https://cal.example.com/studio": "https://cal.northline.alt/studio", "https://cal.example.com/studio?utm_source=instagram": "https://cal.northline.alt/studio?utm_source=instagram",
    "https://studio.example.com/portfolio": "https://northline.alt/portfolio", "https://studio.example.com/pricing": "https://northline.alt/pricing",
    "https://studio.example.com/visit": "https://northline.alt/visit", "https://studio.example.com/winter": "https://northline.alt/winter",
    "https://go.example.com/r/book-a-call": "https://go.northline.alt/r/book-a-call", "https://go.example.com/r/weddings": "https://go.northline.alt/r/weddings",
    "https://go.example.com/r/packages": "https://go.northline.alt/r/packages", "https://go.example.com/r/flyer": "https://go.northline.alt/r/flyer",
    "https://drive.example.com/studio/brand-kit": "https://drive.northline.alt/brand-kit", "https://drive.example.com/studio/reel-templates": "https://drive.northline.alt/reel-templates",
    "https://docs.example.com/studio/feedback": "https://docs.northline.alt/feedback", "leads.studio.example.com": "leads.northline.alt", "studio.example.com": "northline.alt",
    "Book a call | https://cal.example.com/studio\nPortfolio | https://studio.example.com/portfolio": "Book a call | https://cal.northline.alt/studio\nPortfolio | https://northline.alt/portfolio"
  };
  /* The first set of all, only used when the list of records says that this browser still holds that one */
  var MOVED_FIRST = {
    "Pixel2Tech": "Northline Studio", "Asad Farooq": "Adil Rehman", "@pixel_2tech": "@northline.studio", "@asadf_creations": "@northline.films", "@candybra.store": "@northline.cafe",
    "@Pixel2Tech": "@NorthlineStudio", "@pixel2tech": "@northlinestudio", "@asadfarooq": "@northlinestudio", "hira@pixel2tech.com": "hira@northline.alt", "usman@pixel2tech.com": "usman@northline.alt",
    "Pixel2Tech is booking video retainers for January. Three slots left.": "Northline Studio is booking video retainers for January. Three slots left.",
    "Follow @pixel_2tech for daily editing tips.": "Follow @northline.studio for daily editing tips.",
    "#reels #videoediting #contentcreator #socialmediamarketing #pixel2tech": "#reels #videoediting #contentcreator #socialmediamarketing #videostudio",
    "https://pixel2tech.com/portfolio": "https://northline.alt/portfolio", "https://pixel2tech.com/pricing": "https://northline.alt/pricing", "https://pixel2tech.com/winter": "https://northline.alt/winter",
    "https://pixel2tech.com/visit": "https://northline.alt/visit", "leads.pixel2tech.com": "leads.northline.alt", "pixel2tech.com": "northline.alt",
    "https://cal.example.com/pixel2tech": "https://cal.northline.alt/studio", "https://cal.example.com/pixel2tech?utm_source=instagram": "https://cal.northline.alt/studio?utm_source=instagram",
    "https://drive.example.com/pixel2tech/brand-kit": "https://drive.northline.alt/brand-kit", "https://drive.example.com/pixel2tech/reel-templates": "https://drive.northline.alt/reel-templates",
    "https://docs.example.com/pixel2tech/feedback": "https://docs.northline.alt/feedback",
    "Book a call | https://cal.example.com/pixel2tech\nPortfolio | https://pixel2tech.com/portfolio": "Book a call | https://cal.northline.alt/studio\nPortfolio | https://northline.alt/portfolio"
  };
  function moveNames() {
    var m = get(MANIFEST, null);
    if (!m || !m.ids || m.names === 1) return;
    if (/pixel_2tech/.test(String(m.ids["sm-stats"]))) Object.keys(MOVED_FIRST).forEach(function (k) { MOVED[k] = MOVED_FIRST[k]; });
    var hit = false, saved = true;
    var walk = function (v) {
      if (typeof v === "string") { if (!Object.prototype.hasOwnProperty.call(MOVED, v)) return v; hit = true; return MOVED[v]; }
      if (Array.isArray(v)) return v.map(walk);
      if (v && typeof v === "object") Object.keys(v).forEach(function (k) { v[k] = walk(v[k]); });
      return v;
    };
    eachSample(m, function (k, list, kind) {
      var sig = m.sig && m.sig[k], swap = {}, words = {}; hit = false;
      list.forEach(function (x) {
        var what = kind(x), old, now;
        if (what === "own") return;
        old = ID[k](x);
        walk(x);
        if (k === "sm-campaigns") (Array.isArray(x.ads) ? x.ads : []).forEach(function (a) {
          var draw = a && /^data:image\/jpeg/.test(a.src || "") && (a.id === "ad-price" && a.fileName === "flat-price.jpg" ? picPrice : a.id === "ad-checklist" && a.fileName === "checklist.jpg" ? picIdeas : null), src = draw && draw();
          if (src) { a.src = src; hit = true; }
        });
        now = ID[k](x);
        if (now !== old) swap[old] = now;
        if (what === "sample" && sig && sig[old]) words[now] = hash(WORDS[k](x));
      });
      if (!hit) return;
      if (k === "sm-reviews") { var box = get(k, null); box.items = list; list = box; }
      if (!put(k, list)) { saved = false; return; }
      m.ids[k] = m.ids[k].map(function (i) { return swap[i] || i; });
      if (sig) { Object.keys(swap).forEach(function (i) { if (sig[i]) { sig[swap[i]] = sig[i]; delete sig[i]; } }); Object.keys(words).forEach(function (i) { sig[i] = words[i]; }); }
    });
    var rv = get("sm-reviews", null), place = rv && Array.isArray(rv.places) && rv.places.filter(function (p) { return p && p.id === "pl-demo" && MOVED[p.url]; })[0];
    if (place) { place.url = MOVED[place.url]; saved = put("sm-reviews", rv) && saved; }
    if (saved) m.names = 1; /* a full browser store: tried again at the next start */
    put(MANIFEST, m);
  }
  var NAMES = { "sm-posts": ["post", "posts"], "sm-inbox": ["message or comment", "messages and comments"], "sm-wa-local-threads": ["WhatsApp chat", "WhatsApp chats"],
    "sm-contacts": ["contact", "contacts"], "sm-outreach": ["brand", "brands"], "sm-stats": ["analytics record", "analytics records"], "sm-sites": ["site", "sites"],
    "sm-campaigns": ["campaign", "campaigns"], "sm-competitors": ["competitor", "competitors"], "sm-reviews": ["review", "reviews"], "sm-assignees": ["team member", "team members"], "sm-links": ["short link", "short links"] };
  /* What is sample data right now, in words, and how many sample records the user has made their own */
  function summary() {
    var m = get(MANIFEST, null), parts = [], other = 0, edited = 0, total = 0;
    if (m && m.ids) eachSample(m, function (k, list, kind) {
      var n = 0;
      list.forEach(function (x) { var t = kind(x); if (t === "sample") n++; else if (t === "edited") edited++; });
      total += n;
      if (!n) return;
      if (NAMES[k]) parts.push(n + " " + NAMES[k][n === 1 ? 0 : 1]); else other += n;
    });
    if (other) parts.push(other + (other === 1 ? " saved item" : " saved items"));
    return { total: total, edited: edited, text: parts.length > 1 ? parts.slice(0, -1).join(", ") + " and " + parts[parts.length - 1] : parts.join("") };
  }
  /* No starter data wanted: remember it */
  function turnOff() {
    try {
      ls.setItem(OFF, "1");
      if (ls.getItem("sm-wa-local-threads") === null) ls.setItem("sm-wa-local-threads", "[]");
    } catch (e) {}
  }
  /* Numbers over 90 days and saved posts of the sample competitors, by name. Also given to sample records from before these existed. */
  var rivals = function () {
    var f = null; try { f = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }); } catch (e) {}
    var day = function (n) { var d = new Date(Date.now() + n * DAY); return f ? f.format(d) : d.toISOString().slice(0, 10); };
    var OFF_DAYS = [-91, -63, -42, -28, -14, -3], n = 0;
    var one = function (note, counts, perWeek, posts) {
      return { note: note, log: counts.map(function (c, i) { return { date: day(OFF_DAYS[i]), followers: c, posts: perWeek[i] === undefined ? perWeek[0] : perWeek[i] }; }),
        ideas: posts.map(function (x) { return { id: 7770000200 + (++n), text: x[0], why: x[1], format: x[2], stat: x[3], topics: x[4], date: day(x[5]), url: "" }; }) };
    };
    return {
      "Studio Reel Co": one("Same clients as us: cafes and salons. They show the result before the work.", [16900, 17240, 17600, 17890, 18150, 18400], [4, 4, 5, 5, 5, 5], [
        ["Raw clip, then the finished reel, in three seconds", "The result comes first, so nobody scrolls on", "Reel or short", "212K views", ["Before and after"], -9],
        ["What a cafe reel costs, line by line", "Prices are the question every client has", "Carousel", "4.1K saves", ["Pricing"], -23],
        ["Behind the scenes of a one hour shoot", "People see the team and trust it", "Reel or short", "38K views", ["Behind the scenes"], -40]]),
      "Corner Cut Films": one("Small team that grows fast. Look at their first lines.", [5200, 5640, 6080, 6420, 6830, 7150], [3, 4, 5, 6, 6, 6], [
        ["Stop filming in 4K for reels", "It says the opposite of what people expect", "Reel or short", "96K views", ["Camera settings"], -6],
        ["Five hooks we would never use again", "A list people save for later", "Carousel", "2.3K saves", ["Hooks"], -17]]),
      "Frame & Flow": one("Quick lessons, always one idea per clip.", [44100, 46300, 48200, 49900, 51200, 52300], [7, 7, 8, 7, 7, 7], [
        ["One trick, 15 seconds, no intro", "Nothing to wait for", "Reel or short", "540K views", ["Quick tutorials"], -12],
        ["The same clip with three kinds of sound", "You want to hear all three", "Reel or short", "188K views", ["Sound design"], -31]]),
      "Agency Ops": one("Writes for agency owners. Good for our LinkedIn posts.", [8600, 8720, 8850, 8980, 9100, 9200], [3], [
        ["We reviewed 10 homepages this week", "Real pages, clear mistakes, names left out", "Carousel", "1.2K reactions", ["Landing page reviews"], -8],
        ["Why we said no to a big client", "An honest story with a number in it", "Text", "870 reactions", ["Pricing"], -27]]),
      "Cut Lab": one("Long lessons with project files to download.", [29800, 30300, 30700, 31100, 31500, 31800], [1], [
        ["Full edit from start to finish, with the files", "Viewers can follow along on their own computer", "Video", "74K views", ["Editing breakdowns"], -20]]),
      "Bright Edits PK": one("Works in the same city with lower prices.", [12410, 12450, 12500, 12530, 12570, 12600], [4], [
        ["Client result of the week", "The same day every week, so people wait for it", "Photo", "310 comments", ["Client results"], -11]])
    };
  };
  window.OmniDemoData = {
    rivals: rivals,
    active: function () { return !!get(MANIFEST, null); },
    off: function () { try { return ls.getItem(OFF) === "1"; } catch (e) { return false; } },
    summary: summary,
    /* For the sync: a test for untouched sample records under this key, or null when there are none. Sample data is never sent to a server. */
    sample: function (key) {
      var m = get(MANIFEST, null), test = null;
      if (!m || !m.ids) return null;
      if (key === "sm-competitors-meta") return function (x) { return !!x && x.niche === NICHE; };
      if (key === "sm-wa-thread-meta") { var wa = m.ids["sm-wa-local-threads"] || []; return function (k) { return wa.some(function (id) { return k === id || String(k).slice(-id.length - 1) === ":" + id; }); }; }
      if (key === "sm-brand") return function (x) { return !!m.brand && ls.getItem(key) === m.brand; };
      if (key === "sm-reviews") return function (x) { var ids = m.ids[key] || []; return !!x && Array.isArray(x.items) && x.items.length > 0 && x.items.every(function (i) { return ids.indexOf(String(i && i.id)) >= 0; }); };
      if (!m.ids[key]) return null;
      var one = { ids: {}, sig: m.sig }; one.ids[key] = m.ids[key];
      eachSample(one, function (k, list, kind) { test = function (x) { return kind(x) === "sample"; }; });
      return test;
    },
    clear: function () { var n = clearDemo(); turnOff(); return n; },
    restore: function () { try { ls.removeItem(OFF); } catch (e) {} return false; }
  };
  /* "Clear all data" in Settings also wipes the note that sample data is not wanted. Put it back, or the next start fills the app again. */
  var clearing = false;
  document.addEventListener("click", function (e) { if (e.target && e.target.id === "reset-data-btn") clearing = true; }, true);
  window.addEventListener("pagehide", function () { if (clearing && !get(MANIFEST, null)) turnOff(); });

  moveNames();

  /* A first visit starts with an empty list of accounts, never with somebody else's */
  var KNOWN = ["sm-posts", "sm-notes", "sm-connected", "sm-outreach", "sm-stats", "sm-inbox", "sm-custom", "sm-custom-accounts", "sm-account-overrides", "sm-prefs", "sm-backend", MANIFEST, OFF];
  if (ls.getItem("sm-accounts-list") === null && KNOWN.every(function (k) { return ls.getItem(k) === null; })) put("sm-accounts-list", []);

  /* Opened from an invite: this person joins a real team and must not see made-up people and numbers */
  if (/^#team\?.*invite_token=/.test(location.hash || "")) { if (!get(MANIFEST, null)) turnOff(); return; }

  var q = "";
  try { q = new URLSearchParams(location.search).get("demo") || ""; } catch (e) {}
  if (q === "0") { turnOff(); return; }
  if (q === "reset") { clearDemo(); turnOff(); return; }
  if (ls.getItem(OFF) === "1" && q !== "1") return;
  if (get(MANIFEST, null)) return;
  var be = get("sm-backend", null);
  if (be && (be.url || be.email)) return; /* signed in to a server: show that workspace, not starter data */
  try { if (window.sessionStorage.getItem("sm-backend-token")) return; } catch (e) {}
  var EMPTY = ["sm-posts", "sm-outreach", "sm-stats", "sm-inbox", "sm-competitors", "sm-assignees", "sm-bio", "sm-contacts",
    "sm-campaigns", "sm-sites", "sm-wa-local-threads", "sm-custom", "sm-media", "sm-site-blocks"];
  if (q !== "1") {
    var own = get("sm-reviews", null), look = get("sm-brand", null);
    if ((own && own.items && own.items.length) || (look && ((look.colors && look.colors.length) || (look.logo && (look.logo.light || look.logo.dark))))) return;
    for (var i = 0; i < EMPTY.length; i++) { var v = get(EMPTY[i], null); if (Array.isArray(v) ? v.length : v) return; }
  }

  var now = Date.now();
  var pad = function (n) { return (n < 10 ? "0" : "") + n; };
  var fmt = null;
  try { fmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }); } catch (e) {}
  var isoDay = function (n) {
    var d = new Date(now + n * DAY);
    if (fmt) return fmt.format(d);
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  };
  var ago = function (h) { return new Date(now - h * 3600000).toISOString(); };
  var ids = {}, sig = {};
  var seed = function (key, list) {
    var have = get(key, []);
    ids[key] = list.map(function (x) { return ID[key](x); });
    if (WORDS[key]) { sig[key] = {}; list.forEach(function (x) { sig[key][ID[key](x)] = hash(WORDS[key](x)); }); }
    /* never overwrite records the user added, nor a sample the user made their own */
    var here = {}; if (Array.isArray(have)) have.forEach(function (x) { if (x) here[ID[key](x)] = 1; });
    put(key, Array.isArray(have) && have.length ? have.concat(list.filter(function (x) { return !here[ID[key](x)]; })) : list);
  };
  var NID = 7770000000000; /* numeric ids: the app keeps ids as numbers */
  var nid = function () { return ++NID; };

  /* ---- team ---- */
  var team = [
    { id: "mhira", name: "Hira Malik", job: "Video editor", email: "hira@northlinestudio.com", phone: "+92 300 5550101", role: "editor" },
    { id: "musman", name: "Usman Tariq", job: "Social media manager", email: "usman@northlinestudio.com", phone: "+92 321 5550102", role: "admin" },
    { id: "mzara", name: "Zara Ali", job: "Client reviewer", email: "zara@brightcafe.pk", phone: "", role: "viewer" }
  ];
  seed("sm-assignees", team);

  /* ---- posts: two weeks of queue, calendar and history ---- */
  var P = [
    ["Instagram", "ready", -1, "19:00", "Before vs after: the same wedding highlight, graded and cut from 6 minutes to 90 seconds.", "mhira"],
    ["Instagram", "ready", 0, "19:00", "Stop scrolling. This reel explains the hook in 3 seconds.", "mhira"],
    ["LinkedIn Profile", "review", 0, "09:00", "What 5 years of editing taught me about retention: the first 3 seconds decide everything.", "musman"],
    ["TikTok", "ready", 1, "20:00", "3 transitions that look expensive but take two minutes in any editor.", "mhira"],
    ["Facebook Page", "draft", 2, "13:00", "Client spotlight: how a Lahore cafe doubled its reel views in 30 days.", "musman"],
    ["X (Twitter)", "review", 2, "11:30", "Hot take: your hook matters more than your edit. Test five openings before you polish one.", "musman"],
    ["YouTube", "ready", 3, "18:00", "Full breakdown: captions, pacing and sound design in one edit.", "mhira"],
    ["Instagram", "draft", 4, "17:00", "Carousel: 5 mistakes that make your reels feel slow, and the fix for each.", "mhira"],
    ["Threads", "ready", 5, "12:00", "Posting daily is easier when the queue is full on Sunday night.", "musman"],
    ["LinkedIn Page", "ready", 6, "10:00", "Northline Studio is booking video retainers for January. Three slots left.", "musman"],
    ["Pinterest", "draft", 8, "15:00", "Colour grading cheat sheet: warm skin tones in three steps.", "mhira"],
    ["Instagram", "posted", -2, "19:00", "Behind the scenes: editing a 40 minute interview into a 60 second reel.", "mhira"],
    ["LinkedIn Profile", "posted", -3, "09:00", "We moved every client approval into one inbox. Turnaround dropped from 4 days to 1.", "musman"],
    ["Facebook Page", "posted", -4, "13:00", "New on the page: monthly content packages for restaurants and cafes.", "musman"],
    ["YouTube", "posted", -6, "18:00", "How to cut a podcast into ten Shorts in one afternoon.", "mhira"],
    ["TikTok", "posted", -8, "20:00", "Sound design in 60 seconds: why silence makes your cut hit harder.", "mhira"],
    ["Instagram", "posted", -10, "19:00", "A day in the studio: from raw footage to a published reel.", "mhira"],
    ["LinkedIn Profile", "posted", -13, "09:00", "Three things clients ask for in every first call, and how we answer them.", "musman"]
  ];
  /* One draft came back from the reviewer with a note */
  var BACK_POST = "Carousel: 5 mistakes that make your reels feel slow, and the fix for each.";
  /* One posted reel answers comments with a private message, so Comment to DM has something to show */
  var DM_POST = "Behind the scenes: editing a 40 minute interview into a 60 second reel.";
  var DM_RULE = { on: true, match: "word", words: "GUIDE", message: "Hi {{username}}, here is the guide you asked for.",
    link: "https://northline.alt/guide", reply: "Thanks, I'll message you the guide.\nGood choice, the guide is coming to your messages.", siteId: "" };
  var idOf = {};
  /* What a connected platform gives for a posted post: reach (or views), likes, comments, saves, clicks. null: that platform does not give it */
  var RESULTS = { "-2": [1840, null, 164, 23, 61, 12, 38], "-3": [960, null, 58, 14, null, 37, 9], "-4": [410, null, 19, 3, null, 8, 4], "-6": [null, 2310, 142, 17, null, null],
    "-8": [null, 3250, 268, 31, 44, null, 52], "-10": [1420, null, 121, 9, 38, 6, 17], "-13": [780, null, 41, 11, null, 22, 6] };
  /* The kind of a posted post and its hashtags in the first comment, so Analytics can compare them */
  var KIND = { "-2": { post_type: "reel", comment: "#videoediting #behindthescenes" }, "-3": { post_type: "text" }, "-4": { post_type: "carousel" }, "-6": { post_type: "video", comment: "#videoediting" },
    "-8": { post_type: "reel", comment: "#videoediting #sounddesign" }, "-10": { post_type: "reel", comment: "#behindthescenes" }, "-13": { post_type: "carousel" } };
  function resultsOf(day, platform) {
    var r = RESULTS[day], got = {};
    if (!r) return {};
    ["reach", "views", "likes", "comments", "saves", "clicks", "shares"].forEach(function (k, i) { if (typeof r[i] === "number") got[k] = r[i]; });
    return { result_reach: got.reach || 0, result_saves: got.saves || 0, result_clicks: got.clicks || 0,
      result_info: { from: platform.split(" ")[0], at: new Date(Date.now() - 2 * 36e5).toISOString(), got: got } };
  }
  seed("sm-posts", P.map(function (p, i) {
    var post = { id: nid(), order: i + 1, platform: p[0], account: "", date: isoDay(p[2]), time: p[3], status: p[1], text: p[4], media: "",
      comment: "", recycle: 0, workspace_id: null, workspace_name: "", variants: {}, post_type: "post", timezone: "Asia/Karachi",
      assignee: p[5], history: [] };
    if (p[1] === "posted") { Object.assign(post, resultsOf(p[2], p[0])); Object.assign(post, KIND[p[2]] || {}); }
    if (p[1] === "posted" && p[0] === "Instagram") post.account = "@northline.studio";
    if (p[4] === BACK_POST) post.history = [{ at: isoDay(-2), what: "Status Draft -> In review" }, { at: isoDay(-1), what: "Sent back by Usman Tariq: Shorten the first slide and end with one clear question." }];
    if (p[4] === DM_POST) { post.account = "@northline.studio"; post.dm = DM_RULE; }
    idOf[p[4]] = post.id;
    return post;
  }));

  /* ---- inbox: direct messages and, per platform, comments on that platform's own posts ---- */
  /* [platform, account, sender, message, kind, status, day offset, post commented on]. */
  var STUDIO = "A day in the studio: from raw footage to a published reel.", SOUND = "Sound design in 60 seconds: why silence makes your cut hit harder.",
    PODCAST = "How to cut a podcast into ten Shorts in one afternoon.", PACKAGES = "New on the page: monthly content packages for restaurants and cafes.",
    INBOX = "We moved every client approval into one inbox. Turnaround dropped from 4 days to 1.";
  var I = [
    ["Instagram", "@northline.studio", "Nadia Qureshi", "Please send the revised cover today, we are publishing tonight.", "dm", "new", 0, ""],
    ["Instagram", "@northline.studio", "lahore.eats", "Do you work with restaurants? We need 12 reels a month.", "dm", "replied", -3, ""],
    ["Instagram", "@northline.films", "bridal.by.mehwish", "Can you cut our wedding trailer by Friday? We can pay in advance.", "dm", "new", 0, ""],
    ["Instagram", "@northline.cafe", "sweet.tooth.pk", "Is the cake photography package still PKR 15,000?", "dm", "read", -2, ""],
    ["Facebook Page", "Northline Studio", "Ahsan Raza", "Thanks, the delivery was on time.", "dm", "closed", -5, ""],
    ["Facebook Page", "Northline Studio", "Hina Farooq", "Do you edit podcasts too? Two episodes a week.", "dm", "new", -1, ""],
    ["LinkedIn Profile", "Adil Rehman", "Omar Siddiqui", "Interested in a retainer for our agency. Can we talk this week?", "dm", "new", -1, ""],
    ["LinkedIn Profile", "Adil Rehman", "Sana Iqbal", "Loved your post on retention. Could we feature you in our newsletter?", "dm", "read", -4, ""],
    ["YouTube", "@NorthlineStudio", "Kamran Ali", "Business email for sponsorship enquiries?", "dm", "new", -2, ""],
    ["TikTok", "@northlinestudio", "creators.hub.pk", "We run a creator collective. Want to collaborate on a challenge?", "dm", "read", -3, ""],
    ["X (Twitter)", "@northlinestudio", "devika.reads", "Can I get your editing checklist as a PDF?", "dm", "new", -1, ""],

    /* comments: the seventh value is hours ago */
    ["Instagram", "@northline.studio", "brightcafe.lhr", "Loved the reel! Can you share your rates for a monthly package?", "comment", "new", 1.2, STUDIO],
    ["Instagram", "@northline.studio", "fit.with.sana", "How long does a 60 second reel take to edit?", "comment", "new", 3, DM_POST],
    ["Instagram", "@northline.studio", "zainab.films", "That color grade is unreal. Which LUT is this?", "comment", "replied", 27, STUDIO],
    ["Instagram", "@northline.films", "umer.visuals", "The transition at 0:12 is so clean 🔥", "comment", "read", 49, ""],
    ["TikTok", "@northlinestudio", "daily.dua.studio", "Which app do you use for the sound effects?", "comment", "replied", 52, SOUND],
    ["TikTok", "@northlinestudio", "mariam.edits", "Part 2 please!!", "comment", "new", 20, SOUND],
    ["TikTok", "@northlinestudio", "rafay_k", "Sound design is what makes it. Great work.", "comment", "read", 74, SOUND],
    ["YouTube", "@NorthlineStudio", "TechTalk Karachi", "Great breakdown. Could you do one on captions next?", "comment", "new", 22, PODCAST],
    ["YouTube", "@NorthlineStudio", "Bilal Ahmed", "Timestamp 4:30 saved me hours. Thank you.", "comment", "replied", 97, PODCAST],
    ["YouTube", "@NorthlineStudio", "Areeba S", "Can you share the project file?", "comment", "new", 46, PODCAST],
    ["YouTube", "@NorthlineStudio", "Danish Mehmood", "Do the captions come from the same project?", "comment", "read", 110, PODCAST],
    ["LinkedIn Profile", "Adil Rehman", "Taha Mirza", "One inbox cut our review time in half too.", "comment", "read", 51, INBOX],
    ["LinkedIn Profile", "Adil Rehman", "Noor Fatima", "Would love to see the checklist your clients get.", "comment", "new", 25, INBOX],
    ["Facebook Page", "Northline Studio", "Rabia Khan", "Do the packages include photos for a new menu?", "comment", "new", 5, PACKAGES],
    ["Facebook Page", "Northline Studio", "Salman Yousuf", "Congratulations to the team!", "comment", "closed", 80, PACKAGES],
    ["X (Twitter)", "@northlinestudio", "growthwithfaiz", "Agree. Five openings tested is the minimum.", "comment", "read", 76, "Test five openings before you polish one edit"]
  ];
  var RX = {
    "Loved the reel! Can you share your rates for a monthly package?": "like",
    "That color grade is unreal. Which LUT is this?": "like",
    "Timestamp 4:30 saved me hours. Thank you.": "heart",
    "One inbox cut our review time in half too.": "insightful",
    "Congratulations to the team!": "love",
    "Part 2 please!!": "like"
  };
  var REPLIES = {
    "Do you work with restaurants? We need 12 reels a month.": "Yes, restaurants are a big part of our work. I have sent a package outline to your inbox.",
    "That color grade is unreal. Which LUT is this?": "Thank you! It is a custom grade, I will share a free version in the Library soon.",
    "Which app do you use for the sound effects?": "Premiere Pro, with a small folder of our own recordings. Part 2 is coming.",
    "Timestamp 4:30 saved me hours. Thank you.": "Glad it helped, Bilal. Next one covers captions."
  };
  var LIKES = { "That color grade is unreal. Which LUT is this?": 6, "Timestamp 4:30 saved me hours. Thank you.": 11, "Sound design is what makes it. Great work.": 3, "One inbox cut our review time in half too.": 4 };
  /* A comment keeps its exact time, and its day follows from it */
  var commentAt = function (hours) { var at = ago(hours); return { at: at, received_at: fmt ? fmt.format(new Date(at)) : isoDay(0) }; };
  var DM_COMMENTS = [["studio.noor", "GUIDE please, this is exactly what I need.", 2], ["haris.cuts", "Guide! Saving this for my next interview edit.", 23],
    ["ayesha.reels", "How many cameras did you use for this one?", 26]].map(function (c, i) {
    var t = commentAt(c[2]);
    return { id: 7770000900001 + i, platform: "Instagram", account: "@northline.studio", sender: c[0], message: c[1], kind: "comment", reply: "", status: "new",
      received_at: t.received_at, at: t.at, post: DM_POST, post_id: idOf[DM_POST] };
  });
  seed("sm-inbox", I.map(function (m) {
    var x = { id: nid(), platform: m[0], account: m[1], sender: m[2], message: m[3], kind: m[4],
      reply: m[5] === "replied" ? (REPLIES[m[3]] || "Thanks for reaching out. I have sent the details to your inbox.") : "",
      status: m[5], received_at: isoDay(m[6]) };
    if (m[4] === "comment") { var t = commentAt(m[6]); x.at = t.at; x.received_at = t.received_at; if (LIKES[m[3]]) x.likes = LIKES[m[3]]; if (x.reply) x.reply_at = x.received_at; }
    if (m[7]) { x.post = m[7]; if (idOf[m[7]]) x.post_id = idOf[m[7]]; }
    if (RX[m[3]]) x.reaction = RX[m[3]];
    return x;
  }).concat(DM_COMMENTS));
  /* What the Comments page knows about the posts: their numbers, and a comment of our own */
  seed("sm-comment-posts", [[DM_POST, "Instagram", "@northline.studio", 312, 18, 24], [STUDIO, "Instagram", "@northline.studio", 268, 9, 17], [PACKAGES, "Facebook Page", "Northline Studio", 84, 12, 6],
    [PODCAST, "YouTube", "@NorthlineStudio", 141, null, 19], [SOUND, "TikTok", "@northlinestudio", 530, 41, 33], [INBOX, "LinkedIn Profile", "Adil Rehman", 96, 7, 8]].map(function (r) {
    return { id: "p:" + idOf[r[0]], platform: r[1], account: r[2], text: r[0], post_id: idOf[r[0]], likes: r[3], shares: r[4], total: r[5],
      own: r[0] === PACKAGES ? [{ id: nid(), text: "The full list of packages is on our website. Ask here and we answer the same day.", at: ago(90), account: r[2], sent: false }] : [] };
  }));

  /* ---- brand outreach: one brand in every step, from "to write" to won ---- */
  var OUT_TEXT = {
    sent: "Hello {name},\n\nI was looking at {brand} and noticed one thing: {issue}.\n\nI can send you a short example of how to fix it. Would that be useful?",
    followup: "Hello {name},\n\nA quick follow-up on my message about {brand}. What I noticed: {issue}.\n\nShall I send the example here?",
    followup2: "Hello {name},\n\nThis is my last message about {brand}. If now is not the right time, that is fine.\n\nIf you want the example later, just reply here."
  };
  /* brand, account, person, days of [sent, followup, followup2, replied, closed], what was noticed, reply, the rest */
  var O = [
    ["Kolachi Coffee Roasters", "@northline.studio", "Sara", [-24, -21, null, -20, -9], "reels are 40 seconds long and have no captions", "Looks good, let us start with three reels a week.",
      { stage: "won", outcome: "interested", dealValue: 2400, currency: "USD", call_on: isoDay(-17), proposal_on: isoDay(-15), email: "hello@kolachicoffee.pk", phone: "+92 300 8889900", profile_url: "https://www.instagram.com/kolachicoffee/", contact_id: "c-kolachi-coffee", note: "Signed a 3 month retainer." }],
    ["Zameen Fitness", "@northline.studio", "Hamza", [-13, -10, null, -9, null], "the feed has no video after October", "Send me one reel and your prices.",
      { stage: "proposal", outcome: "interested", dealValue: 1200, currency: "USD", call_on: isoDay(-7), proposal_on: isoDay(-5), email: "team@zameenfit.pk", profile_url: "https://www.instagram.com/zameenfitness/", contact_id: "c-zameen-fitness" }],
    ["Lahore Bridal House", "@northline.films", "", [-5, -2, null, null, null], "highlights are uploaded as one 8 minute video", "", { profile_url: "https://www.instagram.com/lahorebridalhouse/" }],
    ["Gulberg Dental", "@northline.studio", "Dr. Amna", [-12, -9, -5, null, null], "there are no reels or Shorts on any channel", "", { email: "front.desk@gulbergdental.alt", via: { sent: "email", followup: "email", followup2: "email" } }],
    ["Bake & Co", "@northline.cafe", "Mina", [-3, null, null, null, null], "story highlights are out of date", "", { phone: "+92 321 5550142", via: { sent: "whatsapp" } }],
    ["Fresh Mart", "@northline.studio", "", [-1, null, null, null, null], "product videos have no sound", "", { email: "marketing@freshmart.alt", via: { sent: "email" } }],
    ["Iqra Academy", "@northline.films", "", [0, null, null, null, null], "the course promo is a still picture", "", { email: "admin@iqra.alt", phone: "+92 345 1112233" }],
    ["Nova Skin Clinic", "@northline.studio", "Hira", [-6, -3, null, -1, null], "before and after pictures are cut off on phones", "Can we talk on the phone tomorrow?",
      { stage: "call", outcome: "interested", call_on: isoDay(1), call_time: "15:00", phone: "+92 333 5550117", profile_url: "https://www.instagram.com/novaskinclinic/" }],
    ["Karachi Book Club", "@northline.films", "Bilal", [-4, null, null, 0, null], "event posts go up after the event", "Interesting. What would this cost for one event?", { profile_url: "https://www.facebook.com/karachibookclub" }],
    ["Noor Jewellers", "@northline.cafe", "Zara", [-15, -12, null, -10, null], "prices are asked in every comment and nobody answers", "Busy with the wedding season, write again next month.", { outcome: "not_now", revisit: isoDay(21), next_action: "send the reply example" }],
    ["Summit Travels", "@northline.studio", "", [-20, -17, null, -14, -12], "tour videos start with a 6 second logo", "We have an agency already.", { stage: "lost", lost_why: "Works with someone else" }],
    ["Green Leaf Cafe", "@northline.studio", "Sana", null, "the menu link opens a blurry photo", "", { email: "sana@greenleaf.alt", profile_url: "https://www.instagram.com/greenleafcafe/" }],
    ["Urban Threads", "@northline.films", "", null, "", "", { profile_url: "https://www.tiktok.com/@urbanthreads" }]
  ];
  seed("sm-outreach", O.map(function (o) {
    var order = ["sent", "followup", "followup2", "replied", "closed"], sd = {}, m = {}, status = "todo";
    order.forEach(function (k, n) {
      if (!o[3] || o[3][n] === null) return;
      sd[k] = isoDay(o[3][n]); status = k;
      if (OUT_TEXT[k]) m[k] = OUT_TEXT[k].replace(/ ?\{name\}/, o[2] ? " " + o[2] : "").replace("{brand}", o[0]).replace("{issue}", o[4]);
    });
    var row = { id: nid(), brand: o[0], from: o[1], date: sd.sent || isoDay(0), status: status, statusDate: sd[status] || isoDay(0), statusDates: sd,
      website_issue: o[4], note: "", reply: o[5], next_action: "" };
    if (o[2]) row.person = o[2];
    if (o[3]) row.messages = m;
    Object.keys(o[6]).forEach(function (k) { row[k] = o[6][k]; });
    return row;
  }));

  /* ---- link in bio and library ---- */
  seed("sm-bio", [
    { name: "Book a free 15 minute call", url: "https://cal.northline.alt/studio", sort: 0 },
    { name: "Portfolio: wedding and brand films", url: "https://northline.alt/portfolio", sort: 1 },
    { name: "Monthly content packages", url: "https://northline.alt/pricing", sort: 2 }
  ]);
  /* short links; clicks per day, the last number is today */
  seed("sm-links", [
    ["Booking page", "book-a-call", "https://cal.northline.alt/studio?utm_source=instagram", 20, [0, 1, 0, 2, 1, 3, 2, 1, 0, 4, 6, 3, 2, 5, 4, 2, 3, 7, 9, 5, 3, 4, 6, 8, 5, 7, 11, 9, 6, 4]],
    ["Wedding portfolio", "weddings", "https://northline.alt/portfolio", 34, [2, 1, 3, 0, 1, 2, 2, 4, 1, 0, 2, 3, 5, 2, 1, 1, 3, 2, 4, 2, 1, 0, 2, 3, 2, 5, 3, 1, 2, 1]],
    ["Content packages", "packages", "https://northline.alt/pricing", 12, [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3, 1, 0, 2, 4, 2, 1, 0, 3, 2, 1, 2]],
    ["Studio flyer", "flyer", "https://northline.alt/visit", 6, []]
  ].map(function (l, i) {
    return { id: "demo-link-" + (i + 1), kind: "counted", name: l[0], slug: l[1], url: "https://go.northline.alt/r/" + l[1], target: l[2], clicks: l[4].reduce(function (a, b) { return a + b; }, 0),
      last: l[4].length ? new Date(now - (i * 3 + 1) * 36e5).toISOString() : "", made: new Date(now - l[3] * 864e5).toISOString(), days: l[4] };
  }));
  seed("sm-media", [
    { name: "Brand kit (logo and colours)", url: "https://drive.northline.alt/brand-kit" },
    { name: "Reel templates", url: "https://drive.northline.alt/reel-templates" },
    { name: "Client feedback tracker", url: "https://docs.northline.alt/feedback" }
  ]);
  seed("sm-custom", [
    { kind: "hashtags", name: "Reels growth (mine)", content: "#reels #videoediting #contentcreator #socialmediamarketing #videostudio" },
    { kind: "caption", name: "Client results (mine)", content: "Results from the last 30 days: more watch time, more saves, more enquiries. Link in bio to book a call." },
    { kind: "cta", name: "Booking CTA (mine)", content: "Want this for your brand? Send us a message and we will plan your first month together." }
  ]);

  /* ---- AI assistant history ---- */
  /* No numbers in these answers: they would be out of date the next day. */
  var chat = function (n, title, ago, q1, a1) { a1.role = "ai"; a1.at = Date.now() - ago * DAY; return { id: 7770000100 + n, title: title, at: a1.at, msgs: [{ role: "user", text: q1, at: a1.at }, a1] }; };
  var draft = function (topic, platform, text) { return { topic: topic, platform: platform, tone: "", lang: "en", n: 0, text: text, note: "", by: "" }; };
  seed("sm-ai-chats", [
    chat(3, "Caption for a wedding reel", 1, "Write an Instagram caption for a wedding reel", { text: "Here is a draft. Change it into your own words.",
      cap: draft("wedding", "Instagram", "The photos show how it looked. The film shows how it felt.\n\nWe kept the small moments in: the nervous laugh, the long hug, the song everyone knew.\n\nSave this for your own wedding list.\n\n#wedding #weddingfilm #weddingreel #bridal #weddingday") }),
    chat(2, "Make a backup", 3, "How do I make a backup?", { text: "Open Settings, Backup, and press Export. You get one file with everything in this browser. Do it weekly.",
      links: [{ l: "Export now", go: { to: "act", id: "backup" } }], asks: ["How do I bring back a backup?"] }),
    chat(1, "Behind the scenes on LinkedIn", 9, "Write a LinkedIn post about our editing process", { text: "Here is a draft. Change it into your own words.",
      cap: draft("our editing process", "LinkedIn Profile", "This is the part you usually do not see.\n\nWe plan for one hour so the work itself goes smoothly.\n\nAsk us anything about how it is made.\n\n#behindthescenes #bts #process") })
  ]);

  /* ---- WhatsApp inbox ---- */
  var T = function (id, name, phone, assignee, unread, resolved, takeover, msgs, notes) {
    /* an answer they wrote back to was sent; the last one still waits */
    var got = msgs.map(function (x) { return x[0]; }).lastIndexOf("inbound");
    var m = msgs.map(function (x, i) {
      return { id: id + "-m" + (i + 1), conversationId: id, direction: x[0], kind: "text", body: x[1],
        status: x[0] === "inbound" ? "received" : i < got ? "marked_sent" : "local_preview", timestamp: ago(x[2]) };
    });
    return { id: id, displayName: name, phone: phone, assignee: assignee, humanTakeover: takeover, resolved: resolved, unreadCount: unread,
      lastMessageAt: m[m.length - 1].timestamp, whisperNotes: (notes || []).map(function (t, i) { return { id: id + "-n" + i, author: "Owner", text: t, createdAt: ago(1) }; }), messages: m };
  };
  seed("sm-wa-local-threads", [
    T("wa-amina-khan", "Amina Khan", "+92 300 1234567", "Owner", 2, false, false,
      [["inbound", "Hi, saw your reel. Can you share pricing for monthly content?", 5], ["outbound", "Hi Amina! Packages start at $750 a month for 12 reels. Want a quick call?", 4.5], ["inbound", "Great, can we book a call tomorrow?", 0.4]],
      ["Wants 12 reels a month, budget around $750."]),
    T("wa-bilal-traders", "Bilal Traders", "+92 321 7654321", "Usman Tariq", 1, false, false,
      [["inbound", "Is my order shipped? We need the video by Friday.", 3], ["outbound", "It is in final review. You will get the link today.", 2.5], ["inbound", "Thanks, please send the 9:16 version too.", 1.2]], []),
    T("wa-nadia-qureshi", "Nadia Qureshi", "+92 333 2223344", "", 1, false, false,
      [["inbound", "Assalamualaikum, do you edit wedding highlights?", 9]], []),
    T("wa-kolachi-coffee", "Kolachi Coffee", "+92 300 8889900", "Hira Malik", 0, false, true,
      [["inbound", "Can you change the music on the second reel?", 20], ["outbound", "Done, sent the new cut. Let us know.", 19], ["inbound", "Perfect, approved.", 18]], ["Client approved reel 2. Invoice next."]),
    T("wa-iqra-academy", "Iqra Academy", "+92 345 1112233", "Usman Tariq", 0, false, false,
      [["inbound", "What is the turnaround for a course promo video?", 40], ["outbound", "Usually 3 working days.", 39]], []),
    T("wa-sara-ahmed", "Sara Ahmed", "+92 312 4445566", "", 0, true, false,
      [["inbound", "Thank you, the final video looks great.", 96], ["outbound", "Glad you like it. Reach out any time.", 95]], [])
  ]);
  seed("sm-wa-saved-replies", [
    { id: "sr-follow-up", title: "Follow-up check-in", templateName: "follow_up_check_in", body: "Hi, just checking in on this. Reply here whenever you are ready to continue." },
    { id: "sr-booking-confirm", title: "Booking confirmation", templateName: "appointment_confirm", body: "Your session is confirmed. Reply here if you need to reschedule." },
    { id: "sr-project-update", title: "Project update", templateName: "project_update", body: "Quick update: your latest draft is ready to review. Let us know what you think." },
    { id: "sr-pricing", title: "Pricing", templateName: "pricing_info", body: "Our monthly retainers start at $750 for 12 short videos. Want a quick call?" }
  ]);

  /* ---- contacts (CRM) ---- */
  var C = function (id, name, email, phone, handle, channel, source, stage, deal, tags, owner, daysAgo, timeline, campaign) {
    return { id: id, name: name, email: email, phone: phone, handle: handle, channel: channel, source: source, stage: stage,
      optedOut: stage === "opted_out", dealValue: deal, utmSource: campaign ? "meta" : "", utmCampaign: campaign || "", funnelName: "", tags: tags, owner: owner,
      createdAt: ago(daysAgo * 24), updatedAt: ago(Math.max(1, daysAgo - 2) * 24 - 5),
      timeline: timeline.map(function (t, i) { return { at: ago(Math.max(1, daysAgo - i * 2) * 24 - 5), source: t[0], text: t[1] }; }) };
  };
  seed("sm-contacts", [
    C("c-amina-khan", "Amina Khan", "amina@brightcafe.pk", "+92 300 1234567", "", "WhatsApp Business", "WhatsApp Inbox", "qualified", 750, ["whatsapp", "hot"], "Owner", 8, [["WhatsApp", "Asked for monthly pricing"], ["Manual", "Added to Contacts"]]),
    C("c-bilal-traders", "Bilal Traders", "", "+92 321 7654321", "@bilaltraders", "Instagram", "Manual inbox", "customer", 1800, ["inbox", "retainer"], "Usman Tariq", 30, [["WhatsApp", "Asked for the 9:16 version"], ["Manual", "Signed 2 month retainer"]]),
    C("c-kolachi-coffee", "Kolachi Coffee Roasters", "hello@kolachicoffee.pk", "+92 300 8889900", "@kolachicoffee", "Instagram", "Brand outreach", "customer", 2400, ["outreach"], "Hira Malik", 21, [["Outreach", "Replied to first message"], ["Manual", "Retainer signed"]]),
    C("c-zameen-fitness", "Zameen Fitness", "team@zameenfit.pk", "", "@zameenfitness", "Instagram", "Brand outreach", "proposal", 1200, ["outreach", "proposal"], "Owner", 6, [["Outreach", "Asked for one reel and pricing"]]),
    C("c-nadia-qureshi", "Nadia Qureshi", "", "+92 333 2223344", "", "WhatsApp Business", "WhatsApp Inbox", "lead", null, ["wedding"], "", 1, [["WhatsApp", "Asked about wedding highlights"]]),
    C("c-iqra-academy", "Iqra Academy", "admin@iqra.alt", "+92 345 1112233", "", "Website / Funnel", "Lead Magnet Funnel", "lead", 900, ["course"], "Usman Tariq", 3, [["Funnel", "Downloaded the content checklist"]], "q1-lead-offer"),
    C("c-noor-fatima", "Noor Fatima", "noor@fatima.alt", "", "", "Website / Funnel", "Lead Magnet Funnel", "opted_out", null, [], "", 12, [["Manual", "Replied STOP"]], "q1-lead-offer")
  ]);

  /* ---- reviews and brand: kept in objects, so they are only added when there is nothing yet ---- */
  if (!get("sm-reviews", null)) {
    var R = function (id, name, stars, text, source, daysAgo, allowed) { return { id: id, name: name, stars: stars, text: text, source: source, url: "", date: isoDay(-daysAgo), allowed: allowed, used: {} }; };
    var reviews = [
      R("rv-demo-1", "Kolachi Coffee Roasters", 5, "The reels finally look like our cafe. We get messages from people who saw them the same evening, and we did not have to film anything twice.", "google", 9, true),
      R("rv-demo-2", "Bilal Traders", 4, "Good work and clear prices. The first cut came one day late, but they told us before and the second one was on time.", "whatsapp", 16, true),
      R("rv-demo-3", "Nida Qureshi", 5, "The wedding video came out beautifully. The whole family watched it again and again, and everything was on time.", "whatsapp", 25, true),
      R("rv-demo-4", "Sara Ahmed", 5, "Thank you, the final video looks great.", "whatsapp", 4, false)
    ];
    ids["sm-reviews"] = reviews.map(ID["sm-reviews"]); sig["sm-reviews"] = {}; reviews.forEach(function (x) { sig["sm-reviews"][x.id] = hash(WORDS["sm-reviews"](x)); });
    put("sm-reviews", { v: 1, places: [{ id: "pl-demo", kind: "other", name: "Our review page", url: DEMO_PLACE }], ask: { text: "", place: "" }, card: { title: "", line: "", place: "" }, items: reviews, asked: { "c-bilal-traders": isoDay(-20) } });
  }
  var demoBrand = "";
  if (!get("sm-brand", null)) {
    put("sm-brand", { v: 1, logo: { light: null, dark: null }, colors: ["#1f3a5f", "#f2b134", "#e8eef6"], fonts: { head: "modern", text: "clean" }, mark: { corner: "br", size: 20, strength: 90 } });
    demoBrand = ls.getItem("sm-brand") || "";
  }

  /* ---- campaigns ---- */
  var adPrice = picPrice(), adIdeas = picIdeas();
  var picWinter = poster("#23415e", "#ffffff", ["Winter content", "bundle"], "Eight videos, one shoot day", { cols: 4, rows: 2, play: true, tones: ["#9fc2d6", "#e8eef2", "#5b88a8", "#d7b08a", "#3c6484"] });
  var adDays = [];
  [[-10, 690, 9, 0, 590, 13, 1], [-9, 940, 13, 1, 1180, 24, 2], [-8, 980, 14, 0, 1240, 25, 1], [-7, 1010, 15, 1, 1290, 27, 3], [-6, 960, 13, 0, 1310, 26, 2], [-5, 990, 14, 1, 1260, 24, 2], [-4, 930, 12, 0, 1350, 28, 3], [-3, 970, 13, 1, 1330, 27, 2], [-2, 950, 12, 1, 1370, 28, 3], [-1, 920, 11, 0, 1390, 29, 3]].forEach(function (r, i) {
    adDays.push({ id: "res-" + (i * 2 + 1), date: isoDay(r[0]), adId: "ad-price", platform: "meta", spend: i ? 11.5 : 7.8, impressions: r[1], reach: Math.round(r[1] * 0.86), clicks: r[2], leads: r[3], sales: r[0] === -3 ? 750 : 0 });
    adDays.push({ id: "res-" + (i * 2 + 2), date: isoDay(r[0]), adId: "ad-checklist", platform: "meta", spend: i ? 12.9 : 6.4, impressions: r[4], reach: Math.round(r[4] * 0.84), clicks: r[5], leads: r[6], sales: 0 });
  });
  seed("sm-campaigns", [
    { id: "cmp-q1-lead-offer", name: "Q1 lead offer", status: "running", channel: "Meta Ads (IG & FB)", objective: "Lead Generation", goal: "leads", platforms: ["meta"], funnelId: "site-lead-funnel", funnelName: "Lead magnet funnel", destinationUrl: "", utmCampaign: "q1-lead-offer", currency: "USD", budgetType: "daily", budget: 25, dailyBudget: 25, target: 15, saleValue: 250, closeRate: 2, startDate: isoDay(-10), endDate: isoDay(16), business: "agency", audience: "Founders who post on Instagram but have no editor", places: "Lahore, Karachi, Dubai", ages: "24-45", headline: "Get 12 reels edited every month", copy: "Flat pricing, 48 hour turnaround.", cta: "Book now", spend: null, clicks: null, leads: null, checks: { page: true, payment: true }, createdAt: ago(24 * 18), approvedAt: ago(24 * 13), launchedAt: isoDay(-10),
      offer: { what: "12 edited reels a month", gain: "you post three times a week without editing", pain: "Editing takes your whole evening?", price: "USD 250 a month" },
      sheet: ["meta:start", "meta:campaign", "meta:set", "meta:ad:ad-price", "meta:ad:ad-checklist", "meta:publish"], links: {},
      ads: [
        { id: "ad-price", name: "Flat price", copy: "Flat pricing, 48 hour turnaround.", headline: "Get 12 reels edited every month", cta: "Book now", src: adPrice, kind: "image", fileName: adPrice ? "flat-price.jpg" : "", w: 1440, h: 1800 },
        { id: "ad-checklist", name: "Free checklist", copy: "Not sure what to post? Take our 30 day checklist. It is free.", headline: "A month of post ideas", cta: "Download", src: adIdeas, kind: "image", fileName: adIdeas ? "checklist.jpg" : "", w: 1440, h: 1800 }],
      log: adDays },
    { id: "cmp-winter-promo", name: "Winter promo (PKR)", status: "pending_approval", channel: "TikTok Ads", objective: "Website Traffic", goal: "traffic", platforms: ["tiktok"], funnelId: "", funnelName: "", destinationUrl: "https://northline.alt/winter", currency: "PKR", dailyBudget: 3000, startDate: isoDay(5), endDate: isoDay(12), audience: "Lahore and Karachi, 18-34", headline: "Winter content bundle", copy: "", cta: "Learn more", spend: null, clicks: null, leads: null, createdAt: ago(24 * 5),
      ads: [{ id: "ad-1", name: "Winter bundle", copy: "Eight short videos from one shoot day. Winter price until 31 January.", headline: "Winter content bundle", cta: "Learn more", src: picWinter, kind: "image", fileName: picWinter ? "winter.jpg" : "", w: 1440, h: 1800 }] },
    { id: "cmp-brand-awareness", name: "Studio introduction", status: "draft", channel: "Multi-Channel", objective: "Brand Awareness", funnelId: "", funnelName: "", destinationUrl: "", currency: "AED", dailyBudget: 50, audience: "", headline: "Meet the studio", copy: "Short-form video for agencies.", cta: "Learn more", spend: null, clicks: null, leads: null, createdAt: ago(24 * 2) }
  ]);

  /* ---- sites and funnels ---- */
  var blk = function (id, type, heading, body, cta) { var b = { id: id, type: type, heading: heading, body: body }; if (cta) b.cta = cta; return b; };
  var toContacts = function (b) { b.formAction = "omni"; return b; };
  var page = function (id, title, slug, seo, leads, blocks, extra) {
    var p = { id: id, title: title, slug: slug, seoDesc: seo, mode: "visual", leads: leads, blocks: blocks, customHtml: "", customCss: "", customJs: "" };
    if (extra) p.ab = extra; return p;
  };
  seed("sm-sites", [
    { id: "site-lead-funnel", name: "Lead magnet funnel", kind: "funnel", domain: "", accent: "#6d28d9", versions: [],
      pages: [
        page("pg-optin", "Opt-in", "opt-in", "Free 30 day content checklist", 38, [
          blk("b1", "hero", "Free 30 day content checklist", "Plan a month of posts in ten minutes.", "Get the checklist"),
          blk("b2", "features", "What is inside", "30 day calendar | Hook swipe file | Caption templates"),
          toContacts(blk("b3", "form", "Send it to me", "Share your email and handle.", "Send request"))],
          { active: "A", variantB: [blk("b1b", "hero", "Stop guessing what to post", "A free 30 day calendar.", "Download now")], notes: { A: "Control", B: "Shorter headline" }, leads: { A: 21, B: 17 } }),
        page("pg-thanks", "Thank you", "thank-you", "Next steps", 0, [blk("b4", "hero", "You are on the list", "Check your inbox for the checklist.")])] },
    { id: "site-studio-web", name: "Studio website", kind: "website", domain: "", accent: "#0ea5e9", versions: [],
      pages: [page("pg-home", "Home", "home", "Short-form video for brands", 11, [
        blk("h1", "hero", "Turn viewers into booked clients", "Weekly short-form edits for brands and creators.", "Book a call"),
        blk("h2", "pricing", "Monthly retainer from $750", "12 short videos | 4 carousels | Cancel any time", "Get started"),
        blk("h3", "faq", "Questions", "How fast is delivery? Three working days for most edits."),
        toContacts(blk("h4", "form", "Tell us about your project", "We answer within one day.", "Send"))])] },
    { id: "site-link-in-bio", name: "Link in bio", kind: "bio", domain: "", accent: "#6d28d9", versions: [],
      pages: [page("pg-bio", "Bio page", "bio", "Links and recent work", 0, [
        { id: "bp", type: "bio-profile", heading: "Northline Studio", handle: "@northline.studio", body: "Short-form video and social content." },
        { id: "bl", type: "bio-links", heading: "Links", body: "Book a call | https://cal.northline.alt/studio\nPortfolio | https://northline.alt/portfolio" }])] }
  ]);

  /* ---- analytics: 7 accounts x 8 weekly records, so trends, deltas and rankings all have history ---- */
  var A = [
    ["Instagram", "@northline.studio", 3900, 9.5, 3.4, 0.065, 6],
    ["Instagram", "@northline.films", 2600, 6, 2.8, 0.055, 4],
    ["LinkedIn Profile", "Adil Rehman", 1700, 5, 3.1, 0.045, 3],
    ["YouTube", "@NorthlineStudio", 1200, 8.5, 5.2, 0.05, 2],
    ["TikTok", "@northlinestudio", 900, 11, 6, 0.07, 5],
    ["Facebook Page", "Northline Studio", 3100, 2.5, 1.6, 0.035, 4],
    ["X (Twitter)", "@northlinestudio", 640, 1.8, 2.2, 0.03, 7]
  ];
  var OFFS = [-91, -63, -35, -28, -21, -14, -7, 0], rows = [];
  A.forEach(function (a, ai) {
    OFFS.forEach(function (t, ti) {
      var wob = ((ai * 7 + ti * 5) % 9) - 4;
      var f = Math.round(a[2] + (t + 91) * a[3] + wob);
      var r = Math.round(f * a[4] * (0.9 + ((ti * 3 + ai) % 5) * 0.05));
      rows.push({ date: isoDay(t), platform: a[0], account: a[1], followers: f, reach: r,
        engagement: Math.round(r * a[5] * (0.92 + ((ti + ai * 2) % 4) * 0.05)), posts_count: 0, source: "manual" });
    });
  });
  seed("sm-stats", rows);

  /* ---- competitors ---- */
  var K = [
    ["Studio Reel Co", "Instagram", "@studioreelco", "https://www.instagram.com/studioreelco/", 18400, 5, "Reel / Short", "Before and after edit in three seconds", ["Before and after", "Pricing", "Behind the scenes"]],
    ["Corner Cut Films", "Instagram", "@cornercutfilms", "https://www.instagram.com/cornercutfilms/", 7150, 6, "Reel / Short", "Stop filming in 4K for reels", ["Hooks", "Camera settings"]],
    ["Frame & Flow", "TikTok", "@frameandflow", "https://www.tiktok.com/@frameandflow", 52300, 7, "Reel / Short", "One trick, 15 seconds, no intro", ["Quick tutorials", "Transitions", "Sound design"]],
    ["Agency Ops", "LinkedIn Profile", "Creative Ops", "", 9200, 3, "Carousel", "We reviewed 10 homepages this week", ["Landing page reviews", "Pricing"]],
    ["Cut Lab", "YouTube", "@cutlab", "https://www.youtube.com/@cutlab", 31800, 1, "Long video", "Full edit breakdown with project files", ["Editing breakdowns", "Gear"]],
    ["Bright Edits PK", "Facebook Page", "Bright Edits PK", "", 12600, 4, "Post", "Client result of the week", ["Client results", "Offers"]]
  ], R = rivals();
  seed("sm-competitors", K.map(function (k) {
    return { id: nid(), name: k[0], platform: k[1], handle: k[2], url: k[3], followers: k[4], cadence: k[5], format: k[6],
      topHookNote: k[7], contentPillars: k[8], source: "Manual public note", checkedAt: isoDay(-3), note: R[k[0]].note, log: R[k[0]].log, ideas: R[k[0]].ideas };
  }));
  put("sm-competitors-meta", { niche: NICHE, dismissed: ["sug-ig-edit", "sug-li-agency", "sug-tt-creator"] });

  /* ---- ideas, signatures, saved media ---- */
  var iso = function (h) { return ago(h); };
  seed("sm-ideas", [
    { id: "idea-retention", title: "3 editing mistakes that kill retention", channel: "Instagram", notes: "Use a before/after split screen.", stage: "todo", createdAt: iso(72), updatedAt: iso(72) },
    { id: "idea-client", title: "Client story: cafe doubled its reel views", channel: "Facebook Page", notes: "Ask Kolachi Coffee for a short quote.", stage: "in_progress", createdAt: iso(60), updatedAt: iso(20) },
    { id: "idea-captions", title: "How we caption a reel in five minutes", channel: "YouTube", notes: "Screen recording, 6 minutes.", stage: "ready", createdAt: iso(120), updatedAt: iso(30) },
    { id: "idea-pricing", title: "What a monthly retainer includes", channel: "LinkedIn Profile", notes: "Carousel with the three tiers.", stage: "unassigned", createdAt: iso(10), updatedAt: iso(10) }
  ]);
  seed("sm-signatures", [
    { id: "sig-cta", name: "Booking CTA", channel: "", body: "Want this for your brand? Send us a message and we will plan your first month.", createdAt: iso(200) },
    { id: "sig-follow", name: "Follow line", channel: "Instagram", body: "Follow @northline.studio for daily editing tips.", createdAt: iso(200) }
  ]);
  /* Flat sample covers: one colour, the words large, and one simple shape. Lines are split with "|". */
  var cover = function (bg, ink, t, shape) {
    var lines = t.split("|"), svg = "<svg xmlns='http://www.w3.org/2000/svg' width='640' height='640'><rect width='640' height='640' fill='" + bg + "'/>" + (shape || "") +
      lines.map(function (line, i) { return "<text x='48' y='" + (592 - (lines.length - 1 - i) * 72) + "' font-family='Segoe UI,Arial,sans-serif' font-size='64' font-weight='700' fill='" + ink + "'>" + line + "</text>"; }).join("") + "</svg>";
    return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
  };
  var art = {
    play: "<circle cx='320' cy='224' r='104' fill='#fff'/><path d='M290 168l88 56-88 56z' fill='#3b1a78'/>",
    bars: [150, 90, 210, 120, 250, 170, 110].map(function (h, i) { return "<rect x='" + (48 + i * 80) + "' y='" + (320 - h) + "' width='48' height='" + h + "' rx='12' fill='#0b3b3a'/>"; }).join(""),
    lines: "<rect x='48' y='72' width='544' height='220' rx='24' fill='#fff'/><rect x='88' y='190' width='330' height='24' rx='12' fill='#7a2e0e'/><rect x='88' y='230' width='220' height='24' rx='12' fill='#eeb48c'/>",
    cup: "<path d='M176 120h240v120a96 96 0 0 1-96 96h-48a96 96 0 0 1-96-96z' fill='#fff'/><path d='M416 152h28a48 48 0 0 1 0 96h-32' fill='none' stroke='#fff' stroke-width='26'/>",
    swatch: ["#8a4b2a", "#c98455", "#e8b98d", "#f6dfc8"].map(function (c, i) { return "<rect x='" + (48 + i * 136) + "' y='72' width='136' height='240' fill='" + c + "'/>"; }).join(""),
    split: "<rect x='48' y='72' width='264' height='240' fill='#8b93a7'/><rect x='328' y='72' width='264' height='240' fill='#f2b8a0'/>"
  };
  seed("sm-media-library", [
    { id: "media-cover-1", name: "Reel cover: wedding highlight", src: cover("#4c1d95", "#ffffff", "Wedding|highlight", art.play), kind: "image", mime: "image/svg+xml", width: 640, height: 640, savedAt: iso(48) },
    { id: "media-cover-2", name: "Carousel cover: 5 slow-reel mistakes", src: cover("#bfe3df", "#0b3b3a", "5 slow reel|mistakes", art.bars), kind: "image", mime: "image/svg+xml", width: 640, height: 640, savedAt: iso(30) },
    { id: "media-cover-3", name: "Thumbnail: caption breakdown", src: cover("#f7d3bb", "#7a2e0e", "Caption|breakdown", art.lines), kind: "image", mime: "image/svg+xml", width: 640, height: 640, savedAt: iso(12) },
    { id: "media-cover-4", name: "Client story: Lahore cafe", src: cover("#1f5f4a", "#ffffff", "A cafe, twice|the reel views", art.cup), kind: "image", mime: "image/svg+xml", width: 640, height: 640, savedAt: iso(60) },
    { id: "media-cover-5", name: "Colour grading: warm skin tones", src: cover("#fbf3ea", "#4a2512", "Warm skin|in three steps", art.swatch), kind: "image", mime: "image/svg+xml", width: 640, height: 640, savedAt: iso(80) },
    { id: "media-cover-6", name: "Before and after: the grade", src: cover("#232733", "#ffffff", "Before|and after", art.split), kind: "image", mime: "image/svg+xml", width: 640, height: 640, savedAt: iso(96) }
  ]);

  /* The published posts show a picture from the media library; one shows a picture of the website. Nothing is loaded from outside. */
  var pic = {}, covers = get("sm-media-library", []);
  pic[idOf[DM_POST]] = "media-cover-6"; pic[idOf[PACKAGES]] = "media-cover-4"; pic[idOf[PODCAST]] = "media-cover-3";
  pic[idOf[SOUND]] = "media-cover-2"; pic[idOf[STUDIO]] = "media-cover-1";
  /* Coming posts with a cover of their own subject show it too */
  pic[idOf[P[0][4]]] = "media-cover-1"; pic[idOf[P[4][4]]] = "media-cover-4"; pic[idOf[BACK_POST]] = "media-cover-2"; pic[idOf[P[10][4]]] = "media-cover-5";
  put("sm-posts", get("sm-posts", []).map(function (p) {
    var c = pic[p.id] && covers.filter(function (x) { return x && x.id === pic[p.id]; })[0];
    try {
      if (c && !p.media) p.media = "data:image/svg+xml;base64," + btoa(decodeURIComponent(c.src.split(",")[1]));
      if (p.id === idOf[INBOX] && !p.media) p.media = new URL("website/screens/queue.webp", location.href).href;
    } catch (e) {}
    return p;
  }));

  /* ---- My team: who takes care of which message, brand and campaign ---- */
  if (!get("sm-team", null)) {
    var idsOf = function (key, field, words) { return get(key, []).filter(function (x) { return x && words.indexOf(x[field]) > -1; }).map(function (x) { return String(x.id); }); };
    put("sm-team", { reviewer: "me", roster: [],
      work: {
        mhira: { cm: idsOf("sm-inbox", "sender", ["fit.with.sana", "mariam.edits", "Areeba S"]) },
        musman: { dm: idsOf("sm-inbox", "sender", ["Hina Farooq", "Omar Siddiqui"]), out: idsOf("sm-outreach", "brand", ["Bake & Co", "Lahore Bridal House"]), cmp: ["cmp-winter-promo"] }
      },
      log: [
        { at: ago(74), text: "Zara Ali was added to the team", p: "mzara", s: 1 },
        { at: ago(50), text: "1 campaign given to Usman Tariq", p: "musman", s: 1 },
        { at: ago(27), text: "3 comments given to Hira Malik", p: "mhira", s: 1 }
      ] });
  }

  try { ls.removeItem(OFF); } catch (e) {}
  put(MANIFEST, { at: new Date(now).toISOString(), ids: ids, sig: sig, brand: demoBrand, names: 1 });
  try { ls.setItem("sm-demo-toast", "1"); } catch (e) {}
  try { if (q === "1" && history.replaceState) history.replaceState(null, "", location.pathname + location.hash); } catch (e) {}
})();

/* A card in Settings that empties the workspace or fills it again. The pages themselves carry no label (owner, 26 Dec). */
(function () {
  "use strict";
  var D = window.OmniDemoData;
  if (!D) return;
  function signedIn() { try { var b = JSON.parse(localStorage.getItem("sm-backend")); return !!(b && (b.url || b.email)); } catch (e) { return false; } }
  function load() { D.restore(); location.search = "?demo=1"; }
  function remove() {
    var s = D.summary();
    var msg = "Empty this workspace? What you added" + (s.edited ? " or rewrote" : "") + " stays.";
    askConfirm(msg, { okLabel: "Empty it" }).then(function (yes) {
      if (!yes) return;
      D.clear();
      try { sessionStorage.setItem("sm-demo-removed", "1"); } catch (e) {}
      location.reload();
    });
  }
  function paint() {
    var on = D.active();
    var sec = document.getElementById("s-settings");
    if (!sec || document.getElementById("starter-data-card")) return;
    var card = document.createElement("div");
    card.className = "panel"; card.id = "starter-data-card";
    var h = document.createElement("h3"); h.textContent = "Start fresh";
    var p = document.createElement("p"); p.className = "hintline";
    p.textContent = on
      ? "Clears what this workspace came with: " + D.summary().text + ". What you added stays."
      : signedIn() ? "This workspace holds only your own work."
      : "This workspace holds only your own work. You can fill it with a ready studio and clear it again.";
    card.appendChild(h); card.appendChild(p);
    if (on || !signedIn()) {
      var b = document.createElement("button"); b.type = "button"; b.className = on ? "ghost" : "btn"; b.id = "starter-data-btn";
      b.textContent = on ? "Empty this workspace" : "Fill this workspace";
      b.addEventListener("click", on ? remove : load);
      card.appendChild(b);
    }
    sec.appendChild(card);
  }
  function toastOnce() {
    if (typeof window.toast !== "function") return;
    try {
      if (sessionStorage.getItem("sm-demo-removed") === "1") {
        sessionStorage.removeItem("sm-demo-removed");
        window.toast("Workspace emptied. It is yours now.", load);
        return;
      }
      localStorage.removeItem("sm-demo-toast");
    } catch (e) {}
  }
  window.addEventListener("load", function () { paint(); setTimeout(toastOnce, 900); });
})();
