/* The do-not-contact list, kept with the signed-in account as well as in this browser.
   Stopping always wins: a brand on either side is added to the other. A brand leaves the list only when the person
   pressed "Allow again", here or on another device. Without a server the list in this browser works on its own. */
(() => {
  "use strict";
  const STATE = "sm-outreach-stops-sync", PATH = "/api/outreach/opt-outs", MAX = 5000;
  const key = b => String(b || "").trim().replace(/^@+/, "").replace(/\s+/g, " ").normalize("NFC").toLowerCase(); // as the server does it
  /* The account this browser's data belongs to. Another account never gets this list. */
  const account = () => { const me = backend.token ? backend.url + "|" + backend.email : ""; return me && localOwnerScope() === me ? me : ""; };
  /* shared = brands both sides had; allow = "Allow again" pressed here and not on the server yet; refused = the server does not take this name */
  function state() {
    const s = store.get(STATE, null), list = v => Array.isArray(v) ? v.filter(x => typeof x === "string") : [], ok = s && s.scope === account();
    return { scope: account(), shared: list(ok && s.shared), allow: list(ok && s.allow), refused: list(ok && s.refused) };
  }
  /* Read, change, write in one step: a button pressed while the server is answering must not be lost. */
  const edit = fn => { const s = state(); fn(s); try { localStorage.setItem(STATE, JSON.stringify(s)); } catch { /* asked again next time */ } };
  let applying = false, running = null, again = false, problem = "";

  function changed(brand, on) {
    if (applying || !account()) return;
    const k = key(brand);
    edit(s => {
      if (on) s.shared = s.shared.filter(x => x !== k); // a new stop must reach the server again
      s.allow = s.allow.filter(x => key(x) !== k); if (!on) s.allow.push(brand);
    });
    sync();
  }
  function here(brand, on, day) { // a change that came from the server
    applying = true;
    try {
      const rows = outStopRows().filter(x => key(x.brand) !== key(brand));
      if (on) rows.push({ brand, date: validDate(day) ? day : karachiDate() });
      if (!store.set("sm-outreach-opt-outs", rows.slice(-MAX))) return false;
      outStopsChanged(); window.OmniContacts?.outreachOptOut?.(brand, on);
      return true;
    } finally { applying = false; }
  }
  const tell = (brand, blocked) => beFetch(PATH, { method: "POST", body: JSON.stringify({ brand, blocked }) });

  async function round() {
    const me = account(), epoch = authEpoch, same = () => epoch === authEpoch && account() === me;
    const d = await beFetch(PATH, { quietRead: true, cache: "no-store" });
    if (!same() || !Array.isArray(d.opt_outs)) return;
    const server = new Map(d.opt_outs.map(x => [key(x.brand), x]));
    let painted = false;
    for (const brand of state().allow) {
      const k = key(brand);
      if (server.has(k)) { await tell(brand, false); if (!same()) return; server.delete(k); }
      edit(s => { s.allow = s.allow.filter(x => x !== brand); s.shared = s.shared.filter(x => x !== k); });
    }
    for (const row of outStopRows()) {
      const k = key(row.brand), s = state();
      if (server.has(k) || s.refused.includes(k)) continue;
      if (s.shared.includes(k)) { painted = here(row.brand, false) || painted; continue; } // allowed again on another device
      try { await tell(row.brand, true); } catch (e) { if (e.status !== 400) throw e; edit(x => x.refused.push(k)); continue; }
      if (!same()) return;
      server.set(k, row);
    }
    const mine = new Set([...outStopRows().map(x => x.brand), ...state().allow].map(key)); // "Allow again" pressed a moment ago counts too
    for (const [k, row] of server) if (!mine.has(k)) painted = here(row.brand, true, String(row.created_at || "").slice(0, 10)) || painted;
    edit(s => { s.shared = [...server.keys()]; });
    if (painted) preserveFocus(() => { renderOutreach(); renderDash(); }); else paintOutreachStops();
  }
  /* One round at a time. A change made during a round starts one more. */
  function sync() {
    if (!account()) return Promise.resolve();
    if (running) { again = true; return running; }
    running = (async () => {
      try { do { again = false; await round(); } while (again); problem = ""; }
      catch (e) { problem = e.message || "no answer"; paintOutreachStops(); }
      finally { running = null; }
    })();
    return running;
  }
  /* One line under the list: where it is saved. */
  function place() {
    if (!backend.token) return "Saved in this browser only.";
    if (!account()) return "Saved in this browser only. Your other data here is not linked to this sign-in yet (Settings, Server login).";
    return problem ? "Saved in this browser. The server copy is not up to date yet, it is tried again when you open this page." : "Saved in this browser and with your sign-in, so your other devices use it too.";
  }

  window.OmniOutreachStops = Object.freeze({ changed, sync, place });
  sync();
})();
