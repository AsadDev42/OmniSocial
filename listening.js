// Public comments only. Read from the current result lists so account resets
// and pagination invalidate the analysis without duplicating provider caches.
(() => {
  "use strict";
  const desk = document.getElementById("comments-sources");
  if (!desk) return;
  const panel = document.createElement("details");
  panel.className = "workspace-surface listening";
  panel.innerHTML = `
    <summary>Social listening</summary>
    <p class="sub">Load public comments below or paste one mention per line. Only this sample is analyzed. English tone estimates can miss context or sarcasm.</p>
    <label>Brand or keywords, separated by commas
      <input type="search" maxlength="240" placeholder="Brand name, product, hashtag">
    </label>
    <label>Source<select>
      <option value="all">All loaded comments</option><option>Instagram</option><option>YouTube</option>
      <option value="paste">Pasted mentions</option>
    </select></label>
    <label hidden>Mentions, optionally starting with YYYY-MM-DD and a space
      <textarea rows="4" maxlength="100000"></textarea>
    </label>
    <label>Tone<select><option value="">All tones</option><option>Positive</option><option>Negative</option><option>Unclear</option></select></label>
    <p role="status"></p><ol></ol>
    <button class="ghost" type="button" hidden>Show more</button>
    <button class="plain" type="button">Clear analysis</button>`;
  desk.before(panel);
  const search = panel.querySelector("input"), paste = panel.querySelector("textarea");
  const [source, filter] = panel.querySelectorAll("select");
  const status = panel.querySelector('[role="status"]'), list = panel.querySelector("ol");
  const [more, clear] = panel.querySelectorAll("button");
  let limit = 20;
  function tone(text) {
    const positive = /\b(love|great|excellent|amazing|helpful|thanks|perfect|happy)\b/i.test(text);
    const negative = /\b(hate|bad|broken|terrible|awful|disappointed|refund|worst|unhappy)\b/i.test(text);
    if (positive === negative || /\b(not|never|no|isn't)\b/i.test(text)) return "Unclear";
    return positive ? "Positive" : "Negative";
  }
  function records() {
    if (source.value === "paste") return paste.value.split(/\r?\n/).map(line => {
      const date = line.match(/^(\d{4}-\d\d-\d\d)\s+/);
      return {name:"Pasted", date: date?.[1], text:line.slice(date?.[0].length || 0).trim()};
    }).filter(r => r.text);
    const rows = [];
    for (const [name, selector] of [["Instagram","#ig-public-comments"],["YouTube","#yt-comments-results ol"]]) {
      if (source.value !== "all" && source.value !== name) continue;
      const feed = desk.querySelector(selector);
      if (!feed || feed.closest("[hidden]")) continue;
      for (const li of feed.children) {
        const text = li.querySelector("p:last-of-type")?.textContent;
        if (text) rows.push({name, text, date:li.querySelector("time")?.dateTime});
      }
    }
    return rows;
  }
  function render() {
    list.replaceChildren();
    more.hidden = true;
    paste.parentElement.hidden = source.value !== "paste";
    if (!panel.open) return;
    const terms = search.value.toLowerCase().split(",").map(s => s.trim()).filter(Boolean);
    const rows = records();
    const hits = rows.filter(row => {
      const value = row.text.toLowerCase();
      return !terms.length || terms.some(term => value.includes(term));
    });
    const totals = {Positive:0, Negative:0, Unclear:0};
    const today = Math.floor(Date.now()/86400000);
    let recent = 0, previous = 0;
    for (const row of hits) {
      row.tone = tone(row.text);
      totals[row.tone]++;
      const age = today - Math.floor(Date.parse(row.date)/86400000);
      if (age >= 0 && age < 7) recent++;
      if (age >= 7 && age < 14) previous++;
    }
    const shown = hits.filter(row => !filter.value || filter.value === row.tone);
    const spike = recent >= 3 && recent >= 2 * previous;
    status.textContent = rows.length ? [
      hits.length + " matches in " + rows.length + " comments.",
      totals.Positive + " positive, " + totals.Negative + " negative, " + totals.Unclear + " unclear.",
      (spike ? "Mention spike in this sample. " : "") + "Dated matches in the last 7 UTC days: " + recent + " vs " + previous + " in the prior 7.",
      shown.length + " match the tone filter."
    ].join(" ") : "No comments in this source yet.";
    for (const row of shown.slice(0, limit)) {
      const li = document.createElement("li"), text = document.createElement("p");
      li.textContent = [row.name, row.date?.slice(0,10), row.tone].filter(Boolean).join(" · ");
      text.dir = "auto";
      text.textContent = row.text;
      li.append(text);
      list.append(li);
    }
    more.hidden = shown.length <= limit;
  }
  function reset() {
    search.value = paste.value = filter.value = "";
    source.value = "all";
    limit = 20;
    render();
  }
  panel.addEventListener("input", () => { limit = 20; render(); });
  panel.addEventListener("toggle", render);
  more.onclick = () => { limit += 20; render(); };
  clear.onclick = () => { reset(); search.focus(); };
  new MutationObserver(render).observe(desk, {subtree:true, childList:true, attributes:true, attributeFilter:["hidden"]});
  const section = desk.closest(".section");
  new MutationObserver(() => {
    if (!section.classList.contains("active")) { panel.open = false; reset(); }
  }).observe(section,{attributes:true,attributeFilter:["class"]});
})();
