/* Analytics, the parts that answer "is it enough?" and "what should I make more of?":
   Goals, Interactions, What gets results, You and your competitors.
   app.js draws the page and calls these with the context of anContext(). Every number is one the page already knows;
   where a platform gives nothing, the cell says so. */
(function () {
  "use strict";
  const sum = (ps, k) => { let s = 0, n = 0; ps.forEach(p => { const v = value(p, k); if (v !== null) { s += v; n++; } }); return n ? s : null; };
  /* saves and clicks can be typed in, the others come from the platform */
  const value = (p, k) => { const typed = p["result_" + k]; return typed || anGot(p, k); };
  const KINDS = [["likes", "Likes"], ["comments", "Comments"], ["shares", "Shares"], ["saves", "Saves"], ["clicks", "Clicks"]];
  const head = (title, text, more) => `<div class="an-h"><div><h3 class="ad-ct">${title}</h3><p class="ad-cs">${text}</p></div>${more || ""}</div>`;
  const bar = pct => `<span class="an-bar"><i class="posted" data-dyn="width:${Math.max(0, Math.min(100, pct))}%"></i></span>`;

  /* ---- Goals: one number per goal, always for all accounts of this workspace ---- */
  const GOALS = [["followers", "Followers", "Followers"], ["reach", "Weekly reach", "Weekly reach"], ["rate", "Engagement rate", "Engagement rate in %"], ["posts", "Posts this month", "Posts a month"]];
  const LIMIT = { followers: 1e11, reach: 1e11, rate: 100, posts: 1000 };
  function readGoals() {
    const raw = appPrefs().goals, out = {};
    if (raw && typeof raw === "object") GOALS.forEach(([k]) => { const n = Number(raw[k]); if (n > 0 && n <= LIMIT[k]) out[k] = k === "rate" ? Math.round(n * 10) / 10 : Math.round(n); });
    return out;
  }
  /* A straight line through the last 30 days. Without growth, or further than two years away, no day is named. */
  function followerDay(groups, today, cur, goal) {
    const x = anChange(groups, "followers", today, addDaysISO(today, -30)), left = goal - cur;
    if (!(x.diff > 0)) return "";
    const days = Math.ceil(left / (x.diff / 30));
    return days <= 730 ? "At this pace: " + anDay(addDaysISO(today, days)) : "";
  }
  function goalRows() {
    const goals = readGoals(), today = karachiDate(), groups = anGroups().filter(g => g.rows[0].date <= today), month = today.slice(0, 8) + "01";
    const daysIn = new Date(Date.UTC(+today.slice(0, 4), +today.slice(5, 7), 0)).getUTCDate(), day = +today.slice(8), lastDay = today.slice(0, 8) + daysIn;
    const now = {
      followers: anChange(groups, "followers", today, "").cur, reach: anChange(groups, "reach", today, "").cur, rate: anRate(groups, today, "").cur,
      posts: posts.filter(p => p.status === "posted" && p.date >= month && p.date <= today).length };
    return GOALS.filter(([k]) => goals[k]).map(([k, label]) => {
      const goal = goals[k], cur = now[k], unit = k === "rate" ? "%" : "", done = cur !== null && cur >= goal;
      let note = "";
      if (cur === null) note = "Log numbers to see how far you are";
      else if (done) note = "Reached";
      else if (k === "followers") note = [fmtNum(goal - cur) + " to go", followerDay(groups, today, cur, goal)].filter(Boolean).join(". ");
      else if (k === "posts") {
        const planned = posts.filter(p => (p.status === "ready" || p.status === "review") && p.date >= today && p.date <= lastDay && anState(p) === "planned").length, left = goal - cur;
        note = left + " to go in " + plural(daysIn - day + 1, "day", "days") + ". " + (planned >= left ? "Enough is planned" : planned ? planned + " planned" : "Nothing planned");
      } else note = (k === "rate" ? Math.round((goal - cur) * 10) / 10 + " points" : fmtNum(goal - cur)) + " to go";
      return { k, label, goal, cur, done, note, unit };
    });
  }
  function goalsHTML() {
    const rows = goalRows();
    return `<section class="panel an-goals">${head("Goals", "All accounts of this workspace", rows.length ? '<button type="button" class="ghost small" data-an="goals" data-fkey="an-goals">Edit goals</button>' : "")}${rows.length
      ? `<ul class="an-goal-l">${rows.map(r => `<li class="${r.done ? "done" : ""}"><span class="an-goal-n">${r.label}</span><span class="an-goal-v"><b>${r.cur === null ? "Not logged" : (r.k === "rate" ? r.cur : anBig(r.cur)) + r.unit}</b> of ${r.k === "rate" ? r.goal : anBig(r.goal)}${r.unit}</span><span class="an-meter" role="img" aria-label="${r.cur === null ? 0 : Math.min(100, Math.floor(r.cur / r.goal * 100))}% of the goal"><i data-dyn="width:${r.cur === null ? 0 : Math.min(100, r.cur / r.goal * 100)}%"></i></span><small>${esc(r.note)}</small></li>`).join("")}</ul>`
      : `<div class="an-auto"><b>No goal yet</b><p>Set how far you want to get, and see each week if you are on the way.</p><button type="button" class="btn small" data-an="goals" data-fkey="an-goals">Set a goal</button></div>`}</section>`;
  }
  function openGoals() {
    const goals = readGoals();
    postDialog({ title: "Goals", id: "an-goals", okLabel: "Save goals",
      body: `<p class="sub">Leave a field empty for no goal.</p><div class="an-goal-f">${GOALS.map(([k, , u]) => `<label>${u}<input type="text" inputmode="decimal" autocomplete="off" name="${k}" value="${goals[k] || ""}"></label>`).join("")}</div>`,
      onOk: dlg => {
        const next = {}, form = dlg.querySelector("form");
        for (const [k, l] of GOALS) {
          const input = form.elements[k], text = input.value.trim();
          input.removeAttribute("aria-invalid");
          if (!text) continue;
          const n = k === "rate" ? Number(text.replace(/%$/, "").replace(",", ".")) : _num(text);
          if (!(n > 0) || n > LIMIT[k] || (k !== "rate" && !Number.isInteger(n))) {
            input.setAttribute("aria-invalid", "true"); input.focus();
            return l + ": " + (k === "rate" ? "enter a percentage up to 100, for example 4.5." : k === "posts" ? "enter a whole number up to 1,000." : "enter a whole number, for example 20000 or 20k.");
          }
          next[k] = k === "rate" ? Math.round(n * 10) / 10 : n;
        }
        if (!setAppPrefs({ goals: Object.keys(next).length ? next : undefined })) return false;
        renderStats(); toast(Object.keys(next).length ? "Goals saved" : "Goals removed");
      } });
  }

  /* ---- Interactions: what people did with the posts of this period ---- */
  function interactions(c) {
    const was = c.days ? c.mine.filter(p => p.status === "posted" && p.date && p.date >= c.prevFrom && p.date <= c.before) : [];
    return KINDS.map(([k, label]) => { const now = sum(c.done, k), old = sum(was, k); return { k, label, now, diff: now === null || old === null ? null : now - old }; });
  }
  function interactionsHTML(c) {
    const rows = interactions(c), known = rows.filter(r => r.now !== null), total = known.reduce((s, r) => s + r.now, 0), max = Math.max(1, ...known.map(r => r.now));
    const withAny = c.done.filter(p => KINDS.some(([k]) => value(p, k) !== null)).length;
    return `<section class="panel an-inter">${head("Interactions", "What people did with the posts of this period", known.length ? `<div class="ad-cv"><b>${anBig(total)}</b><span class="an-delta">${anBig(Math.round(total / withAny))} per post</span></div>` : "")}${known.length
      ? `<ul class="an-inter-l${rows.some(r => r.diff !== null) ? " has-diff" : ""}">${rows.map(r => `<li><span>${r.label}</span>${r.now === null ? '<span class="an-nil">No numbers</span>' : bar(r.now / max * 100) + `<b>${anBig(r.now)}</b>${r.diff === null ? "" : r.diff ? `<span class="an-delta ${r.diff > 0 ? "up" : "down"}"><b>${r.diff > 0 ? "+" : "-"}${anBig(Math.abs(r.diff))}</b></span>` : '<span class="an-delta">Same</span>'}`}</li>`).join("")}</ul>${withAny < c.done.length ? `<p class="an-note">From ${withAny} of ${plural(c.done.length, "post", "posts")}. The others have no numbers yet.</p>` : ""}`
      : `<p class="ad-none">${c.done.length ? "Likes, comments and shares come in from connected accounts." : "No post is marked Posted in this period."}</p>`}</section>`;
  }

  /* ---- What gets results: format, hashtag, length ---- */
  let by = "format";
  const BY = [["format", "Format"], ["tag", "Hashtag"], ["length", "Text length"]];
  const FORMAT = { reel: "Reel or short", story: "Story", carousel: "Carousel", video: "Video", text: "Text" };
  const formatOf = p => FORMAT[p.post_type] || (p.platform === "YouTube" ? "Video" : "Photo or text");
  const words = p => String(effectiveVariant(p) || p.text || "");
  const tagsOf = p => { const m = new Map(); ((words(p) + " " + (p.comment || "")).match(/#[\p{L}\p{N}_]+/gu) || []).forEach(t => { if (!/^#\d+$/.test(t) && !m.has(t.toLowerCase())) m.set(t.toLowerCase(), t); }); return [...m.values()]; };
  const lengthOf = p => { const n = charCount(words(p)); return n < 80 ? "Short, under 80" : n < 200 ? "Medium, 80 to 199" : "Long, 200 and more"; };
  /* A post is measured against the usual result of its own account, so a big account does not decide which format wins. */
  function kinds(c, mode) {
    const of = mode === "tag" ? tagsOf : p => [mode === "length" ? lengthOf(p) : formatOf(p)], who = p => p.platform + "|" + anNorm(p.account);
    const base = new Map(), groups = new Map(), list = c.done.filter(p => resultOf(p, "reach") > 0);
    list.forEach(p => { const b = base.get(who(p)) || [0, 0]; b[0] += resultOf(p, "reach"); b[1]++; base.set(who(p), b); });
    list.forEach(p => of(p).forEach(name => { const key = name.toLowerCase(), g = groups.get(key) || { name, ps: [] }; g.ps.push(p); groups.set(key, g); }));
    return [...groups.values()].map(g => {
      const fair = g.ps.filter(p => base.get(who(p))[1] > 1), acts = g.ps.map(p => KINDS.reduce((s, [k]) => s + (value(p, k) || 0), 0));
      const lift = fair.length > 1 ? fair.reduce((s, p) => { const b = base.get(who(p)); return s + resultOf(p, "reach") / (b[0] / b[1]); }, 0) / fair.length - 1 : null;
      return { name: g.name, n: g.ps.length, reach: Math.round(g.ps.reduce((s, p) => s + resultOf(p, "reach"), 0) / g.ps.length), acts: Math.round(acts.reduce((a, b) => a + b, 0) / g.ps.length), lift, views: g.ps.some(p => !p.result_reach) };
    }).sort((a, b) => (b.n > 1) - (a.n > 1) || b.reach - a.reach).slice(0, 8);
  }
  function kindsHTML(c) {
    const rows = kinds(c, by), max = Math.max(1, ...rows.map(r => r.reach)), any = c.done.some(p => resultOf(p, "reach") > 0), best = rows.filter(r => r.lift !== null && r.lift >= .05).sort((a, b) => b.lift - a.lift)[0];
    const seg = any ? `<div class="an-seg" role="group" aria-label="Compare posts by">${BY.map(([k, l]) => `<button type="button" aria-pressed="${k === by}" data-an="kinds" data-v="${k}" data-fkey="an-kinds-${k}">${l}</button>`).join("")}</div>` : "";
    const table = rows.length ? `<table class="an-table an-cmp an-kinds-t"><thead><tr><th scope="col">${BY.find(x => x[0] === by)[1]}</th><th scope="col" class="num">Posts</th><th scope="col" class="num">Reach</th><th scope="col" class="num">Interactions</th></tr></thead><tbody>${rows.map(r => `<tr><th scope="row">${esc(r.name)}</th><td class="num" data-l="Posts">${r.n}</td><td class="num" data-l="Reach"><span class="an-cmp-f"><b>${anBig(r.reach)}</b>${bar(r.reach / max * 100)}</span></td><td class="num" data-l="Interactions">${anBig(r.acts)}</td></tr>`).join("")}</tbody></table>` : "";
    const say = best ? `${best.name} posts reach ${Math.round(best.lift * 100)}% more than usual for their account.` : rows.length ? "No clear winner yet." : "";
    return `<section class="panel an-kinds">${head("What gets results", "Average per post in this period", seg)}${table
      ? `<p class="an-say">${esc(say)}</p>${table}${rows.some(r => r.views) ? '<p class="an-note">Views stand in where the platform gives no reach.</p>' : ""}`
      : `<p class="ad-none">${any ? "No hashtags in these posts." : "Posts with a reach show here which kind works best."}</p>`}</section>`;
  }

  /* ---- You and your competitors, on the platforms both use ---- */
  function rivals(c) {
    const today = c.today, sides = c.scope ? new Set((c.scope.parts || [c.scope]).map(s => compSide(s.platform))) : null, from = c.before, weeks = Math.max(1, (c.days || anGap(c.first, today) + 1) / 7);
    const theirs = competitors.filter(x => !sides || sides.has(compSide(x.platform))).map(x => {
      const log = x.log.filter(r => r.date <= today), last = log[log.length - 1]; if (!last) return null;
      const old = from ? log.filter(r => r.date <= from).pop() || log[0] : log[0];
      return { id: numId(x.id), name: x.name, platform: x.platform, followers: last.followers, pct: old !== last && old.followers > 0 ? (last.followers - old.followers) / old.followers * 100 : null, week: log.filter(r => r.posts !== null).pop()?.posts ?? null };
    }).filter(Boolean);
    const on = new Set(theirs.map(r => compSide(r.platform)));
    const own = c.groups.filter(g => on.has(compSide(g.platform))).map(g => {
      const x = anChange([g], "followers", today, from); if (x.cur === null) return null;
      const base = x.diff === null ? null : x.cur - x.diff, one = c.groups.filter(o => o.platform === g.platform).length < 2;
      const mine = c.done.filter(p => p.platform === g.platform && (one || anNorm(p.account) === anNorm(g.account))).length;
      return { me: true, name: g.account || g.platform, platform: g.platform, followers: x.cur, pct: base > 0 ? x.diff / base * 100 : null, week: mine / weeks };
    }).filter(Boolean);
    return { theirs, rows: [...own, ...theirs].sort((a, b) => (b.pct ?? -1e9) - (a.pct ?? -1e9)), own };
  }
  function rivalsHTML(c) {
    const { rows, theirs, own } = rivals(c), open = '<button type="button" class="ghost small" data-act="openSection" data-ev="click" data-args=\'["competitors"]\'>Open Competitors</button>', shown = [...rows.filter(r => r.me).slice(0, 2), ...rows.filter(r => !r.me).slice(0, 3)].sort((a, b) => rows.indexOf(a) - rows.indexOf(b));
    const rank = own.filter(r => r.pct !== null).map(r => rows.indexOf(r) + 1).sort((a, b) => a - b)[0], me = rank && rows[rank - 1];
    const sample = c.sample || theirs.length > 0 && competitors.every(compIsSample);
    return `<section class="panel an-rivals">${head("You and your competitors", "Same platforms, fastest growth first", theirs.length ? open : "")}${!theirs.length
      ? `<div class="an-auto"><b>${competitors.length ? "None on this platform" : "No competitor yet"}</b><p>${competitors.length ? "Add one with its followers to compare." : "Add three accounts you want to beat and note their followers once a week."}</p><button type="button" class="btn small" data-act="openSection" data-ev="click" data-args='["competitors"]'>Open Competitors</button></div>`
      : `<p class="an-say">${esc(!own.length ? "Log followers of your own account there to compare." : me ? `${me.name} grows ${rank === 1 ? "fastest" : "as number " + rank} of ${rows.length}.` : "Log your followers once more to see your growth.")}</p><table class="an-table an-cmp an-riv-t"><thead><tr><th scope="col">Account</th><th scope="col" class="num">Followers</th><th scope="col" class="num">Growth</th><th scope="col" class="num">Posts a week</th></tr></thead><tbody>${shown.map(r => `<tr class="${r.me ? "sel" : ""}"><th scope="row"><span class="an-cmp-a">${anChip(r.platform, "pl")}<span>${esc(r.name)}<small>${r.me ? "You, " : ""}${esc(r.platform)}</small></span></span></th><td class="num" data-l="Followers">${anBig(r.followers)}</td><td class="num" data-l="Growth">${r.pct === null ? '<span class="an-nil">One record</span>' : `<span class="an-delta ${r.pct > 0 ? "up" : r.pct < 0 ? "down" : ""}"><b>${compPct(r.pct)}</b></span>`}</td><td class="num" data-l="Posts a week">${r.week === null ? '<span class="an-nil">Not noted</span>' : compWeek(r.week)}</td></tr>`).join("")}</tbody></table>${rows.length > shown.length || sample ? `<p class="an-note">${[rows.length > shown.length ? shown.length + " of " + rows.length + " accounts." : "", sample ? "Includes sample accounts." : ""].filter(Boolean).join(" ")}</p>` : ""}`}</section>`;
  }

  /* The same numbers for the Client report and the text report. Goals and competitors stay inside the app. */
  function reportRows(c) {
    const acts = interactions(c).filter(r => r.now !== null), forms = kinds(c, "format");
    return { acts, forms };
  }
  function paper(c, table) {
    const { acts, forms } = reportRows(c);
    return (acts.length ? `<section><h2>Interactions</h2>${table(["Kind", "Number", "Against the period before"], acts.map(r => [r.label, fmtNum(r.now), r.diff === null ? "Nothing to compare" : anSigned(r.diff)]))}</section>` : "")
      + (forms.length > 1 ? `<section><h2>Results by format</h2>${table(["Format", "Posts", "Reach per post", "Interactions per post"], forms.map(r => [esc(r.name), fmtNum(r.n), fmtNum(r.reach), fmtNum(r.acts)]))}</section>` : "");
  }
  function md(c, cell) {
    const { acts, forms } = reportRows(c), out = [];
    if (acts.length) out.push("## Interactions", "", ...acts.map(r => "- " + r.label + ": " + fmtNum(r.now)), "");
    if (forms.length > 1) out.push("## Results by format", "", "| Format | Posts | Reach per post | Interactions per post |", "| --- | ---: | ---: | ---: |", ...forms.map(r => "| " + [r.name, r.n, fmtNum(r.reach), fmtNum(r.acts)].map(cell).join(" | ") + " |"), "");
    return out;
  }

  window.OmniAnalyticsMore = {
    top: c => `<div class="an-two">${interactionsHTML(c)}${goalsHTML()}</div>`,
    bottom: c => `<div class="an-two">${kindsHTML(c)}${rivalsHTML(c)}</div>`,
    run: { goals: openGoals, kinds: v => { if (BY.some(x => x[0] === v)) { by = v; renderStats(); } } },
    paper, md, interactions, kinds, rivals, goalRows
  };
  /* This file comes after app.js, because it reads the competitors that app.js loads. An address or a refresh that opens Analytics has drawn the page by then: draw it again with these parts. */
  if (document.getElementById("an-dash")) renderStats();
})();
