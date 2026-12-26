/* Two pages in front of the app: "Sign in" (?page=signin) and "Create account" (?page=signup).
   They fill in the fields of Settings, Server login and use the same login (backendAuth in app.js), so there is one way in, not two. */
(function () {
  "use strict";
  const $ = id => document.getElementById(id), url = new URL(location.href);
  const T = {
    signin: { title: "Sign in", sub: "Your posts, messages and team, on every device.", go: "Sign in", ask: "No account yet?", other: "signup", link: "Create account" },
    signup: { title: "Create your account", sub: "Keep your work on more than one device and add your team.", go: "Create account", ask: "Already have an account?", other: "signin", link: "Sign in" },
    forgot: { title: "Reset your password", sub: "We send a code to your email.", go: "Send code", ask: "Remember it?", other: "signin", link: "Sign in" }
  };
  const invite = () => window.OmniTeam?.savedInvite() || null; // someone who came with an invite link goes back to it afterwards
  let mode = T[url.searchParams.get("page")] ? url.searchParams.get("page") : "", root = null, askServer = false;
  const host = () => { try { return new URL($("be-url").value || backend.url).host; } catch { return ""; } };
  const icon = p => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const EYE = '<path d="M2 12s3.600-7 10-7 10 7 10 7-3.600 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>';
  const logos = ["instagram", "facebook", "tiktok", "youtube", "linkedin", "x", "threads", "pinterest", "whatsapp", "telegram", "bluesky", "reddit"];
  const field = (id, label, attrs, hint) => `<div class="au-field"><label for="${id}">${label}</label><input id="${id}" ${attrs}>${hint ? `<p class="au-hint" id="${id}-h">${hint}</p>` : ""}</div>`;

  function paint() {
    const t = T[mode], known = !askServer && host(), keep = $("au-mail")?.value ?? (invite()?.email || backend.email || ""), name = $("au-name")?.value ?? myName(), typedUrl = $("au-url")?.value;
    document.title = t.title + " | OmniSocial";
    root.innerHTML = `<div class="au-main"><a class="au-logo" href="website/" aria-label="OmniSocial home"><img class="mark-light" src="brand/omnisocial.svg" width="131" height="26" alt=""><img class="mark-dark" src="brand/omnisocial-dark.svg" width="131" height="26" alt=""></a>
      <form class="au-form" novalidate><h1 id="au-title" tabindex="-1">${t.title}</h1><p class="au-sub"></p>
      ${mode === "signup" ? field("au-name", "Your name", 'autocomplete="name" maxlength="80"') : ""}
      ${field("au-mail", "Email", 'type="email" autocomplete="username" autocapitalize="off" spellcheck="false" required')}
      ${mode === "forgot" ? "" : `<div class="au-field"><span class="au-top"><label for="au-pass">Password</label>${mode === "signin" ? '<button type="button" class="au-text" data-au="forgot">Forgot password?</button>' : ""}</span>
        <span class="au-pass"><input id="au-pass" type="password" autocomplete="${mode === "signup" ? "new-password" : "current-password"}" required${mode === "signup" ? ' minlength="8" aria-describedby="au-pass-h"' : ""}><button type="button" data-au="eye" aria-label="Show password" aria-pressed="false">${icon(EYE)}</button></span>
        ${mode === "signup" ? '<p class="au-hint" id="au-pass-h">8 characters or more</p>' : ""}</div>`}
      ${SERVER_URL ? "" : known ? '<p class="au-server"><span>Server <b></b></span><button type="button" class="au-text" data-au="server">Change</button></p>'
        : field("au-url", "Server address", 'type="url" inputmode="url" autocapitalize="off" spellcheck="false" placeholder="https://your-server.com" required aria-describedby="au-url-h"', "Your team owner has it.")}
      <p class="au-err" role="alert"></p>
      <button type="submit" class="btn au-go">${t.go}</button>
      ${mode === "forgot" ? '<button type="button" class="ghost au-wide" data-au="code">I have a code</button>' : ""}
      <p class="au-other">${t.ask} <button type="button" class="au-text" data-au="${t.other}">${t.link}</button></p>
      ${mode === "forgot" ? "" : `<div class="au-or"><span>or</span></div><button type="button" class="ghost au-wide" data-au="skip">Use it without an account</button><p class="au-hint au-mid">Your work then stays in this browser.</p>`}
      </form></div>
      <aside class="au-side" aria-hidden="true"><h2>Every post, every platform, one calendar</h2><ul>${logos.map(l => `<li><svg class="au-${l}" width="26" height="26"><use href="website/platform-icons.svg#${l}"/></svg></li>`).join("")}</ul><div class="au-shot"><img src="website/screens/hero.webp" width="2160" height="1290" alt=""></div></aside>`;
    root.querySelector(".au-sub").textContent = invite() && mode !== "forgot" ? "Then you join " + (invite().team || "the team") + "." : t.sub;
    $("au-mail").value = keep;
    if ($("au-name")) $("au-name").value = name;
    if (SERVER_URL) return;
    if (known) root.querySelector(".au-server b").textContent = known; else $("au-url").value = typedUrl || $("be-url").value || backend.url || "";
  }
  function fail(text, input) {
    root.querySelector(".au-err").textContent = text;
    root.querySelectorAll("[aria-invalid]").forEach(i => i.removeAttribute("aria-invalid"));
    if (input) { input.setAttribute("aria-invalid", "true"); input.focus(); }
  }
  function show(next, push) {
    mode = next; askServer = false;
    const to = new URL(location.href); to.searchParams.set("page", mode);
    if (push) history.pushState(history.state, "", to);
    paint(); $("au-title").focus({ preventScroll: true }); root.scrollTop = 0;
  }
  function leave(to) {
    to = to || (invite() ? "team" : "");
    const at = new URL(location.href); at.searchParams.delete("page"); at.hash = to || "";
    root.remove(); root = null; mode = "";
    document.documentElement.classList.remove("has-auth");
    document.querySelectorAll("[data-au-off]").forEach(e => { e.inert = false; delete e.dataset.auOff; });
    history.replaceState(history.state, "", at.pathname + at.search + at.hash);
    openSection(to || "dashboard");
  }
  async function submit(e) {
    e?.preventDefault();
    const mail = $("au-mail"), pass = $("au-pass"), server = $("au-url"), name = $("au-name");
    if (!mail.value.trim()) return fail("Enter your email.", mail);
    if (!mail.checkValidity()) return fail("Enter a valid email address.", mail);
    if (pass && !pass.value) return fail("Enter your password.", pass);
    if (mode === "signup" && ([...pass.value].length < 8 || !pass.value.trim())) return fail("The password needs 8 characters or more.", pass);
    if (server && !server.value.trim()) return fail("Enter the server address.", server);
    fail("");
    if (server) $("be-url").value = server.value.trim();
    $("be-email").value = mail.value.trim();
    if (name?.value.trim()) { store.set("sm-profile-name", name.value.trim()); }
    beStatus("");
    const btn = root.querySelector(".au-go");
    if (mode === "forgot") { await forgotPassword(btn); return fail($("be-status").textContent.replace(/^Failed: /, "")); }
    $("be-pass").value = pass.value;
    await backendAuth(mode === "signup" ? "register" : "login", btn);
    $("be-pass").value = "";
    if (backend.token) return leave();
    fail($("be-status").textContent.replace(/^Failed: /, ""), null);
  }
  function start() {
    if (!mode) return;
    if (backend.token) { root = document.createElement("div"); return leave(); } /* signed in already */
    root = document.createElement("div"); root.id = "auth-page"; root.setAttribute("role", "main");
    [...document.body.children].forEach(e => { if (!/^(SCRIPT|DIALOG)$/.test(e.tagName) && e.id !== "toast" && !e.inert) { e.inert = true; e.dataset.auOff = ""; } });
    document.documentElement.classList.add("has-auth");
    if (invite()?.be) $("be-url").value = invite().be;
    document.body.prepend(root); paint();
    root.addEventListener("submit", submit);
    root.addEventListener("click", e => {
      const b = e.target.closest("[data-au]"); if (!b) return;
      const act = b.dataset.au;
      if (T[act]) show(act, true);
      else if (act === "skip") leave();
      else if (act === "server") { askServer = true; paint(); $("au-url").select(); $("au-url").focus(); }
      else if (act === "code") { if ($("au-url")) { if (!$("au-url").value.trim()) return fail("Enter the server address.", $("au-url")); $("be-url").value = $("au-url").value; } resetWithToken(b).then(() => root && fail($("be-status").textContent.replace(/^Failed: /, ""))); }
      else if (act === "eye") { const p = $("au-pass"), on = p.type === "password"; p.type = on ? "text" : "password"; b.setAttribute("aria-pressed", on); }
    });
    ($("au-name") || $("au-mail")).focus({ preventScroll: true });
  }
  addEventListener("popstate", () => { const p = new URL(location.href).searchParams.get("page"); if (root && T[p]) { mode = p; paint(); } else if (root) leave(); });
  window.OmniAuth = { modes: Object.keys(T), open: next => { mode = next; const to = new URL(location.href); to.searchParams.set("page", next); history.pushState(history.state, "", to); start(); } };
  if (document.readyState === "complete") start(); else document.addEventListener("DOMContentLoaded", start);
})();
