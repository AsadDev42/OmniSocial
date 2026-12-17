/* OmniSocial Phase 2 Agentic Identity, Multi-Hop Delegation, Immutable SHA-256 Evidence Ledger,
   Structured Traces & Queue HITL Trust Drawer (window.OmniTrustAudit).
   Mounted cleanly into #s-team (#team-shared-panel) and #s-queue (#posts HITL drawer) with zero bytes
   added to index.html.
   Strict Zero-CDN CSP: pure DOM construction, class/data-attribute styling, addEventListener bindings,
   zero external CDN URLs, and zero browser-storage secret persistence (one-time private_key_pem values
   stay strictly in closure memory until dismissed). */
(() => {
  "use strict";

  const CONTROL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g;

  const AGENT_TYPES = Object.freeze([
    { id: "mcp_client", label: "External MCP Client" },
    { id: "cli", label: "Omni CLI Instance" },
    { id: "api_key", label: "Public API Client" },
    { id: "orchestrator", label: "Social OS Orchestrator" },
    { id: "subagent", label: "Ephemeral Subagent (15m max)" },
  ]);

  const TRUST_SCOPES = Object.freeze([
    { id: "post.read", label: "post.read", defaultOn: true },
    { id: "post.draft", label: "post.draft", defaultOn: true },
    { id: "post.review", label: "post.review", defaultOn: true },
    { id: "post.ready", label: "post.ready (HIGH trust)", defaultOn: false },
    { id: "post.publish", label: "post.publish (HIGH trust + opt-in)", defaultOn: false },
    { id: "channel.read", label: "channel.read", defaultOn: true },
    { id: "analytics.read", label: "analytics.read", defaultOn: true },
    { id: "queue.read", label: "queue.read", defaultOn: true },
    { id: "slot.read", label: "slot.read", defaultOn: true },
    { id: "rss.write", label: "rss.write", defaultOn: false },
    { id: "webhook.write", label: "webhook.write", defaultOn: false },
    { id: "shortlink.write", label: "shortlink.write", defaultOn: false },
    { id: "trust.read", label: "trust.read", defaultOn: true },
    { id: "mcp.read", label: "mcp.read", defaultOn: true },
    { id: "mcp.write", label: "mcp.write", defaultOn: true },
  ]);

  const NON_UI_METHODS = new Set(["mcp", "cli", "api", "rss", "copilot", "import", "automation"]);

  // Module runtime state (secrets strictly in memory, NEVER localStorage/sessionStorage)
  let booted = false;
  let activeTab = "agents"; // agents | delegations | evidence | traces
  let agents = [];
  let delegations = [];
  let evidenceRows = [];
  let traceSpans = [];

  // Verification / export feedback states
  let ledgerVerifyResult = null; // { intact, count, reason, corrupted_seq, checkedAt }
  let lastExportCmd = "";
  let delegationVerifyResult = null; // { valid, checks, reason, targetLabel }

  // Filter states
  let evFilterAgent = "";
  let evFilterAction = "";
  let evFilterTrace = "";
  let trFilterTrace = "";
  let trFilterAgent = "";

  // Strictly in-memory one-time private key PEM reveal (cleared on dismiss/sign-out/pagehide)
  let pendingPemReveal = null; // { agentId, name, alg, keyId, pem, warning }

  let activeDialog = null;
  let activeDialogOpener = null;
  let queueMutationGuard = false;

  function hooks() {
    return window.OmniAppHooks || null;
  }

  function cc() {
    return window.OmniChannelConnect || null;
  }

  function isSignedIn() {
    return Boolean(hooks()?.getBackend?.()?.token);
  }

  function activeWorkspaceId() {
    return hooks()?.getWorkspaceId?.() || null;
  }

  function wsParams(extra = {}) {
    const params = new URLSearchParams();
    const ws = activeWorkspaceId();
    if (ws) params.set("workspace_id", String(ws));
    for (const [k, v] of Object.entries(extra)) {
      if (v !== undefined && v !== null && String(v).trim() !== "") {
        params.set(k, String(v).trim());
      }
    }
    const qs = params.toString();
    return qs ? "?" + qs : "";
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null && text !== "") node.textContent = String(text);
    return node;
  }

  function cleanStr(v, max = 240) {
    return String(v == null ? "" : v).replace(CONTROL_RE, "").trim().slice(0, max);
  }

  function notify(msg) {
    hooks()?.toast?.(msg);
  }

  function safeParseArray(val) {
    if (Array.isArray(val)) return val;
    if (typeof val === "string") {
      try {
        const parsed = JSON.parse(val);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    return [];
  }

  function safeParseObj(val) {
    if (val && typeof val === "object" && !Array.isArray(val)) return val;
    if (typeof val === "string") {
      try {
        const parsed = JSON.parse(val);
        return parsed && typeof parsed === "object" ? parsed : {};
      } catch {
        return {};
      }
    }
    return {};
  }

  function formatDateTime(iso) {
    if (!iso) return "—";
    try {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return String(iso);
      return d.toLocaleString("en", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });
    } catch {
      return String(iso);
    }
  }

  function shortHash(hash, len = 14) {
    const s = String(hash || "").trim();
    if (!s) return "—";
    if (s.length <= len + 4) return s;
    return s.slice(0, len) + "…";
  }

  function copyText(text, btn, okMsg) {
    const done = () => {
      if (btn) {
        const orig = btn.dataset.origLabel || btn.textContent;
        btn.dataset.origLabel = orig;
        btn.textContent = "Copied";
        setTimeout(() => {
          if (btn.isConnected) btn.textContent = orig;
        }, 1600);
      }
      notify(okMsg || "Copied to clipboard.");
    };
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard.writeText(String(text || "")).then(done).catch(() => notify("Could not access clipboard."));
    } else {
      notify("Clipboard unavailable.");
    }
  }

  function downloadTextFile(filename, content, mime = "application/json") {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function clearEphemeralSecrets() {
    pendingPemReveal = null;
  }

  // ---------- Trust Score & Expiry Formatters ----------

  function normalizeTrust(rawTrust, revokedAt) {
    if (revokedAt) {
      return { score: 0, level: "NONE", breakdown: rawTrust?.breakdown || { revoked: true } };
    }
    const rawScore = Number(rawTrust?.score);
    const score = Number.isFinite(rawScore) ? Math.max(0, Math.min(1, rawScore)) : 1;
    let level = typeof rawTrust?.level === "string" ? rawTrust.level.toUpperCase() : "";
    if (!["HIGH", "MODERATE", "LOW", "NONE"].includes(level)) {
      if (score >= 0.9) level = "HIGH";
      else if (score >= 0.5) level = "MODERATE";
      else if (score > 0) level = "LOW";
      else level = "NONE";
    }
    return {
      score,
      level,
      breakdown: rawTrust?.breakdown && typeof rawTrust.breakdown === "object" ? rawTrust.breakdown : {},
    };
  }

  function createTrustBadge(trustObj, revokedAt) {
    const t = normalizeTrust(trustObj, revokedAt);
    const badge = el("span", "ta-trust-badge", `${t.score.toFixed(2)} · ${t.level}`);
    badge.dataset.trustLevel = t.level;
    const hintMap = {
      HIGH: "HIGH (>= 0.90): Eligible for explicitly opted-in Tier-1 auto-scheduling.",
      MODERATE: "MODERATE (0.50–0.89): Draft/review allowed; all ready/publish forced to Blocking HITL.",
      LOW: "LOW (0.01–0.49): Fail-closed DENY on all writes until key rotation and re-verification.",
      NONE: "NONE (0.00): Revoked and quarantined.",
    };
    badge.title = hintMap[t.level] || "";
    return badge;
  }

  function formatExpiryCountdown(expiresAt, revokedAt) {
    if (revokedAt) return { text: "Revoked", state: "danger" };
    if (!expiresAt) return { text: "No expiry set", state: "ok" };
    const ms = new Date(expiresAt).getTime() - Date.now();
    if (Number.isNaN(ms)) return { text: String(expiresAt), state: "ok" };
    if (ms <= 0) return { text: "Expired", state: "danger" };
    const totalMins = Math.floor(ms / 60000);
    const days = Math.floor(totalMins / 1440);
    const hours = Math.floor((totalMins % 1440) / 60);
    const mins = totalMins % 60;
    if (days > 0) {
      return {
        text: `${days}d ${hours}h left`,
        state: days <= 15 ? "warn" : "ok",
      };
    }
    if (hours > 0) return { text: `${hours}h ${mins}m left`, state: "warn" };
    return { text: `${Math.max(1, mins)}m left`, state: "warn" };
  }

  // ---------- Dialog Helper ----------

  function closeDialog() {
    if (!activeDialog) return;
    const d = activeDialog;
    if (d.open) d.close();
    d.remove();
    activeDialog = null;
    if (activeDialogOpener && typeof activeDialogOpener.focus === "function" && activeDialogOpener.isConnected) {
      activeDialogOpener.focus();
    }
    activeDialogOpener = null;
  }

  function openDialog(title, subtitle, buildFn, opener, extraClass = "") {
    closeDialog();
    activeDialogOpener = opener || document.activeElement;
    const dlg = el("dialog", ("ask cr-dialog ta-dialog " + extraClass).trim());
    dlg.setAttribute("aria-labelledby", "ta-dlg-title");
    activeDialog = dlg;

    const pad = el("div", "ask-pad");
    const head = el("div", "cr-modal-head");
    const titleWrap = el("div");
    const h2 = el("h2", "sheet-title", title);
    h2.id = "ta-dlg-title";
    titleWrap.appendChild(h2);
    if (subtitle) titleWrap.appendChild(el("p", "sub", subtitle));
    const closeBtn = el("button", "ghost small", "Close");
    closeBtn.type = "button";
    closeBtn.addEventListener("click", closeDialog);
    head.append(titleWrap, closeBtn);

    const body = el("div", "cr-modal-body");
    buildFn(body);

    pad.append(head, body);
    dlg.appendChild(pad);
    dlg.addEventListener("cancel", (e) => {
      e.preventDefault();
      closeDialog();
    });
    document.body.appendChild(dlg);
    dlg.showModal();
  }

  // ---------- Backend Fetchers ----------

  async function loadAgents() {
    if (!isSignedIn() || !hooks()?.beFetch) {
      agents = [];
      return [];
    }
    try {
      const res = await hooks().beFetch("/api/trust/agents" + wsParams());
      agents = Array.isArray(res?.agents) ? res.agents : [];
    } catch {
      agents = [];
    }
    if (activeTab === "agents" || activeTab === "delegations") renderTabPanel();
    return agents;
  }

  async function loadDelegations() {
    if (!isSignedIn() || !hooks()?.beFetch) {
      delegations = [];
      return [];
    }
    try {
      const res = await hooks().beFetch("/api/trust/delegations" + wsParams());
      delegations = Array.isArray(res?.delegations) ? res.delegations : [];
    } catch {
      delegations = [];
    }
    if (activeTab === "delegations") renderTabPanel();
    return delegations;
  }

  async function loadEvidence() {
    if (!isSignedIn() || !hooks()?.beFetch) {
      evidenceRows = [];
      return [];
    }
    try {
      const res = await hooks().beFetch(
        "/api/trust/evidence" +
          wsParams({
            limit: 50,
            agent_id: evFilterAgent,
            action_type: evFilterAction,
            trace_id: evFilterTrace,
          })
      );
      evidenceRows = Array.isArray(res?.records)
        ? res.records
        : Array.isArray(res?.evidence)
          ? res.evidence
          : [];
    } catch {
      evidenceRows = [];
    }
    if (activeTab === "evidence") renderTabPanel();
    return evidenceRows;
  }

  async function loadTraces() {
    if (!isSignedIn() || !hooks()?.beFetch) {
      traceSpans = [];
      return [];
    }
    try {
      const res = await hooks().beFetch(
        "/api/trust/traces" +
          wsParams({
            limit: 50,
            trace_id: trFilterTrace,
            agent_id: trFilterAgent,
          })
      );
      traceSpans = Array.isArray(res?.traces)
        ? res.traces
        : Array.isArray(res?.spans)
          ? res.spans
          : [];
    } catch {
      traceSpans = [];
    }
    if (activeTab === "traces") renderTabPanel();
    return traceSpans;
  }

  async function refreshAll() {
    if (!isSignedIn()) {
      agents = [];
      delegations = [];
      evidenceRows = [];
      traceSpans = [];
      renderTabPanel();
      return;
    }
    await Promise.allSettled([loadAgents(), loadDelegations(), loadEvidence(), loadTraces()]);
    renderTabPanel();
  }

  // ---------- 1. Ed25519 Agent Identity Registry Tab ----------

  function buildPemRevealCallout() {
    if (!pendingPemReveal) return null;
    const box = el("div", "ah-secret-callout mb4");
    box.setAttribute("role", "status");
    const head = el("div", "ah-secret-head");
    head.append(
      el("strong", "", `Private key issued for ${pendingPemReveal.name} (${pendingPemReveal.alg})`),
      el("span", "mod-badge warn", "Shown once · Never stored in browser")
    );
    const meta = el(
      "p",
      "hintline",
      `Agent ID: ${pendingPemReveal.agentId} · Key ID: ${pendingPemReveal.keyId || "—"}. ${pendingPemReveal.warning || "Save this PEM key securely for X-Omni-Agent-Sig request signing. OmniSocial stores only the public key."}`
    );
    const pre = el("pre", "mcp-snippet-box ah-secret-code");
    pre.tabIndex = 0;
    pre.appendChild(el("code", "", pendingPemReveal.pem));
    const acts = el("div", "row mt2");
    const copyBtn = el("button", "btn small", "Copy PEM");
    copyBtn.type = "button";
    copyBtn.addEventListener("click", () => copyText(pendingPemReveal.pem, copyBtn, "Private key PEM copied."));
    const dlBtn = el("button", "ghost small", "Download .pem");
    dlBtn.type = "button";
    dlBtn.addEventListener("click", () => {
      const safeName = cleanStr(pendingPemReveal.agentId || "agent", 64).replace(/[^a-z0-9._-]+/gi, "_");
      downloadTextFile(`${safeName}.pem`, pendingPemReveal.pem, "application/x-pem-file");
    });
    const dismissBtn = el("button", "ghost small", "Clear from screen");
    dismissBtn.type = "button";
    dismissBtn.addEventListener("click", () => {
      pendingPemReveal = null;
      renderTabPanel();
    });
    acts.append(copyBtn, dlBtn, dismissBtn);
    box.append(head, meta, pre, acts);
    return box;
  }

  function renderAgentsTab(container) {
    const frag = document.createDocumentFragment();

    const pemCallout = buildPemRevealCallout();
    if (pemCallout) frag.appendChild(pemCallout);

    // Issue New Agent Identity form
    const createCard = el("div", "mod-card ta-card");
    const cHead = el("div", "mod-card-head");
    const cLeft = el("div");
    cLeft.append(
      el("h3", "", "Issue Cryptographic Agent Identity"),
      el("p", "hintline", "Mint an Ed25519 (default) or ECDSA-P256 identity with bounded TTL (max 90d; 15m for ephemeral subagents), scopes, and channel constraints.")
    );
    const refBtn = el("button", "ghost small", "Refresh registry");
    refBtn.type = "button";
    refBtn.addEventListener("click", () => void loadAgents());
    cHead.append(cLeft, refBtn);

    const form = el("form", "ah-form");
    form.noValidate = true;

    const g1 = el("div", "mod-form-grid");
    const nameF = el("div", "field");
    const nameL = el("label", "flabel", "Agent name");
    nameL.htmlFor = "ta-ag-name";
    const nameInp = el("input");
    nameInp.id = "ta-ag-name";
    nameInp.required = true;
    nameInp.maxLength = 80;
    nameInp.placeholder = "e.g. Cursor MCP Publisher";
    nameF.append(nameL, nameInp);

    const typeF = el("div", "field");
    const typeL = el("label", "flabel", "Agent type");
    typeL.htmlFor = "ta-ag-type";
    const typeSel = el("select");
    typeSel.id = "ta-ag-type";
    for (const t of AGENT_TYPES) typeSel.appendChild(new Option(t.label, t.id));
    typeF.append(typeL, typeSel);

    const algF = el("div", "field");
    const algL = el("label", "flabel", "Signature algorithm");
    algL.htmlFor = "ta-ag-alg";
    const algSel = el("select");
    algSel.id = "ta-ag-alg";
    algSel.appendChild(new Option("Ed25519 (Recommended)", "Ed25519"));
    algSel.appendChild(new Option("ECDSA-P256 (Interop)", "ECDSA-P256"));
    algF.append(algL, algSel);

    const ttlF = el("div", "field");
    const ttlL = el("label", "flabel", "TTL (days, max 90)");
    ttlL.htmlFor = "ta-ag-ttl";
    const ttlInp = el("input");
    ttlInp.id = "ta-ag-ttl";
    ttlInp.type = "number";
    ttlInp.min = "1";
    ttlInp.max = "90";
    ttlInp.value = "90";
    ttlF.append(ttlL, ttlInp);

    g1.append(nameF, typeF, algF, ttlF);

    const scopeFs = el("fieldset", "cr-check-grid ah-scope-grid");
    scopeFs.appendChild(el("legend", "flabel", "Scopes (monotonic ceiling enforced by workspace role)"));
    const scopeChecks = [];
    for (const sc of TRUST_SCOPES) {
      const lbl = el("label", "dc-check ah-check-compact");
      const cb = el("input");
      cb.type = "checkbox";
      cb.value = sc.id;
      cb.checked = sc.defaultOn;
      scopeChecks.push(cb);
      lbl.append(cb, el("span", "", sc.label));
      scopeFs.appendChild(lbl);
    }

    const chanF = el("div", "field");
    const chanL = el("label", "flabel", "Channel constraints (optional, comma-separated, e.g. bluesky:@handle, wordpress)");
    chanL.htmlFor = "ta-ag-channels";
    const chanInp = el("input");
    chanInp.id = "ta-ag-channels";
    chanInp.autocomplete = "off";
    chanInp.placeholder = "Leave blank for all permitted workspace channels";
    chanF.append(chanL, chanInp);

    const errEl = el("p", "field-error");
    errEl.setAttribute("role", "alert");
    const submitBtn = el("button", "btn small", "Issue agent identity");
    submitBtn.type = "submit";

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      errEl.textContent = "";
      const name = cleanStr(nameInp.value, 80);
      if (!name) {
        errEl.textContent = "Enter a name for this agent identity.";
        nameInp.focus();
        return;
      }
      const scopes = scopeChecks.filter((c) => c.checked).map((c) => c.value);
      if (!scopes.length) {
        errEl.textContent = "Select at least one scope.";
        return;
      }
      const channelConstraints = cleanStr(chanInp.value, 400)
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const ttlDays = Math.max(1, Math.min(90, Number(ttlInp.value) || 90));
      const ws = activeWorkspaceId();

      submitBtn.disabled = true;
      try {
        const res = await hooks().beFetch("/api/trust/agents", {
          method: "POST",
          body: JSON.stringify({
            ...(ws ? { workspace_id: ws } : {}),
            name,
            agent_type: typeSel.value,
            alg: algSel.value,
            scopes,
            channel_constraints: channelConstraints,
            ttl_days: ttlDays,
          }),
        });
        if (typeof res?.private_key_pem === "string" && res.private_key_pem) {
          pendingPemReveal = {
            agentId: res?.agent?.id || res?.agent?.agent_id || "",
            name: res?.agent?.name || name,
            alg: res?.agent?.alg || algSel.value,
            keyId: res?.agent?.key_id || "",
            pem: res.private_key_pem,
            warning: res?.warning || "",
          };
        }
        nameInp.value = "";
        chanInp.value = "";
        notify(`Issued ${algSel.value} identity "${name}".`);
        await loadAgents();
      } catch (err) {
        errEl.textContent = err?.message || "Could not issue agent identity.";
      } finally {
        if (submitBtn.isConnected) submitBtn.disabled = false;
      }
    });

    form.append(g1, scopeFs, chanF, errEl, submitBtn);
    createCard.append(cHead, form);
    frag.appendChild(createCard);

    // Registered Agents list
    const listCard = el("div", "mod-card ta-card mt4");
    const lHead = el("div", "mod-card-head");
    lHead.append(
      el("h3", "", `Registered Agent Identities (${agents.length})`),
      el("span", "meta-text", "Penalty trust starts at 1.00 and only decreases on server-verified evidence")
    );
    const listWrap = el("div", "list");

    if (!agents.length) {
      const empty = el("div", "empty");
      empty.append(
        el("strong", "", "No agent identities issued yet"),
        el("span", "", "Issue an Ed25519 identity above or create a scoped API key in the AI Agents Hub to see live trust scores here.")
      );
      listWrap.appendChild(empty);
    } else {
      for (const ag of agents) {
        const agId = ag.id || ag.agent_id || "";
        const isRevoked = Boolean(ag.revoked_at);
        const expiry = formatExpiryCountdown(ag.expires_at, ag.revoked_at);
        const scopes = safeParseArray(ag.scopes ?? ag.scopes_json);
        const chans = safeParseArray(ag.channel_constraints ?? ag.channel_constraints_json);
        const trust = normalizeTrust(ag.trust, ag.revoked_at);

        const row = el("div", "item ta-agent-row" + (isRevoked ? " is-revoked" : ""));
        const main = el("div", "main");

        const top = el("div", "meta");
        top.append(
          el("strong", "", ag.name || agId || "Agent"),
          el("code", "ah-mono-chip", agId),
          el("span", "mod-badge", ag.agent_type || "mcp_client"),
          el("span", "mod-badge accent", ag.alg || "Ed25519"),
          createTrustBadge(trust, ag.revoked_at),
          el("span", "mod-badge " + expiry.state, expiry.text)
        );

        const pillRow = el("div", "ah-pill-row");
        for (const sc of scopes) pillRow.appendChild(el("span", "au-meta-pill", sc));
        if (chans.length) {
          for (const ch of chans) pillRow.appendChild(el("span", "mod-badge accent", `Channel: ${ch}`));
        } else {
          pillRow.appendChild(el("span", "meta-text", "All workspace channels"));
        }

        const bdSummary = [];
        if (ag.key_id) bdSummary.push(`Key ID: ${ag.key_id}`);
        if (ag.last_verified_at) bdSummary.push(`Last verified: ${formatDateTime(ag.last_verified_at)}`);
        if (isRevoked && ag.revocation_reason) bdSummary.push(`Revoked reason: ${ag.revocation_reason}`);
        if (trust.breakdown && Object.keys(trust.breakdown).length) {
          const penKeys = Object.entries(trust.breakdown)
            .filter(([, v]) => typeof v === "number" && v !== 0)
            .map(([k, v]) => `${k}: ${v > 0 ? "+" : ""}${Number(v).toFixed(2)}`);
          if (penKeys.length) bdSummary.push(`Score factors: ${penKeys.join(", ")}`);
        }
        const sub = el("div", "desc", bdSummary.join(" · ") || `Issued: ${formatDateTime(ag.issued_at || ag.created_at)}`);

        main.append(top, pillRow, sub);

        const acts = el("div", "acts");
        if (!isRevoked) {
          const rotBtn = el("button", "ghost small", "Rotate key");
          rotBtn.type = "button";
          rotBtn.addEventListener("click", async () => {
            const ok = hooks()?.askConfirm
              ? await hooks().askConfirm(`Rotate cryptographic keypair for "${ag.name || agId}"? A new keypair will be generated immediately.`, { safeDefault: true, okLabel: "Rotate key" })
              : true;
            if (!ok) return;
            rotBtn.disabled = true;
            try {
              const res = await hooks().beFetch(
                "/api/trust/agents/" + encodeURIComponent(String(agId)) + "/rotate" + wsParams(),
                { method: "POST", body: JSON.stringify({ ...(activeWorkspaceId() ? { workspace_id: activeWorkspaceId() } : {}) }) }
              );
              if (typeof res?.private_key_pem === "string" && res.private_key_pem) {
                pendingPemReveal = {
                  agentId: agId,
                  name: res?.agent?.name || ag.name || agId,
                  alg: res?.agent?.alg || ag.alg || "Ed25519",
                  keyId: res?.agent?.key_id || "",
                  pem: res.private_key_pem,
                  warning: res?.warning || "",
                };
              }
              notify(`Rotated keypair for "${ag.name || agId}".`);
              await loadAgents();
            } catch (err) {
              notify("Could not rotate key: " + (err?.message || "Server error."));
            } finally {
              if (rotBtn.isConnected) rotBtn.disabled = false;
            }
          });

          const revBtn = el("button", "ghost small danger-text", "Revoke");
          revBtn.type = "button";
          revBtn.addEventListener("click", async () => {
            const ok = hooks()?.askConfirm
              ? await hooks().askConfirm(
                  `Revoke agent "${ag.name || agId}"? Its trust score drops to 0.00 (NONE) and all descendant delegation links are invalidated immediately.`,
                  { safeDefault: true, okLabel: "Revoke agent" }
                )
              : true;
            if (!ok) return;
            revBtn.disabled = true;
            try {
              const res = await hooks().beFetch(
                "/api/trust/agents/" + encodeURIComponent(String(agId)) + "/revoke" + wsParams(),
                {
                  method: "POST",
                  body: JSON.stringify({
                    ...(activeWorkspaceId() ? { workspace_id: activeWorkspaceId() } : {}),
                    reason: "Manual operator revocation from Trust Console",
                  }),
                }
              );
              const descCount = Number(res?.revoked_delegations ?? res?.revokedDelegationsCount) || 0;
              notify(`Revoked "${ag.name || agId}" (${descCount} descendant delegation${descCount === 1 ? "" : "s"} invalidated).`);
              await Promise.allSettled([loadAgents(), loadDelegations()]);
            } catch (err) {
              notify("Could not revoke agent: " + (err?.message || "Server error."));
            } finally {
              if (revBtn.isConnected) revBtn.disabled = false;
            }
          });

          acts.append(rotBtn, revBtn);
        }
        row.append(main, acts);
        listWrap.appendChild(row);
      }
    }
    listCard.append(lHead, listWrap);
    frag.appendChild(listCard);

    container.replaceChildren(frag);
  }

  // ---------- 2. Multi-Hop Delegation Chains Tab ----------

  function buildAncestorChain(leafLink) {
    const byHash = new Map(delegations.filter((d) => d.link_hash).map((d) => [d.link_hash, d]));
    const chain = [];
    const seen = new Set();
    let cur = leafLink;
    while (cur && !seen.has(cur.link_hash || cur.id)) {
      seen.add(cur.link_hash || cur.id);
      chain.unshift(cur);
      if (cur.parent_link_hash && byHash.has(cur.parent_link_hash)) {
        cur = byHash.get(cur.parent_link_hash);
      } else {
        break;
      }
    }
    return chain;
  }

  async function verifyDelegationChain(chain, label) {
    if (!hooks()?.beFetch) return;
    try {
      const ws = activeWorkspaceId();
      const res = await hooks().beFetch("/api/trust/delegations/verify", {
        method: "POST",
        body: JSON.stringify({
          ...(ws ? { workspace_id: ws } : {}),
          chain,
          delegation_ids: chain.map((c) => c.id).filter(Boolean),
        }),
      });
      const ver = res?.verification && typeof res.verification === "object" ? res.verification : res;
      const valid = Boolean(ver?.valid ?? res?.valid ?? res?.ok);
      const checksObj = ver?.checks || res?.checks || (valid
        ? {
            hops: { ok: true },
            role_ceiling: { ok: true },
            monotonic_scopes: { ok: true },
          }
        : ver?.failurePoint
          ? { [ver.failurePoint]: { ok: false } }
          : {});
      const summaryReason = ver?.reason || res?.reason || res?.error || (valid
        ? `Verified ${ver?.chainLength || chain.length} hop(s) · Root role: ${ver?.rootRole || "verified"} · Effective scopes: ${(ver?.effectiveScopes || []).join(", ") || "scoped"}.`
        : `Fail-closed deny${ver?.failurePoint ? " at " + ver.failurePoint : ""}.`);
      delegationVerifyResult = {
        valid,
        checks: checksObj,
        reason: summaryReason,
        targetLabel: label,
      };
      renderTabPanel();
    } catch (err) {
      delegationVerifyResult = {
        valid: false,
        checks: {},
        reason: err?.message || "Delegation verification failed.",
        targetLabel: label,
      };
      renderTabPanel();
    }
  }

  function renderDelegationsTab(container) {
    const frag = document.createDocumentFragment();

    if (delegationVerifyResult) {
      const box = el("div", "ta-verify-banner mb4");
      box.dataset.state = delegationVerifyResult.valid ? "ok" : "err";
      box.setAttribute("role", "status");
      const top = el("div", "meta");
      top.append(
        el("span", "mod-badge " + (delegationVerifyResult.valid ? "ok" : "danger"), delegationVerifyResult.valid ? "CHAIN VERIFIED" : "FAIL-CLOSED DENY"),
        el("strong", "", delegationVerifyResult.targetLabel || "Delegation chain")
      );
      box.append(top, el("p", "desc mt2", delegationVerifyResult.reason));
      if (delegationVerifyResult.checks && typeof delegationVerifyResult.checks === "object") {
        const entries = Object.entries(delegationVerifyResult.checks);
        if (entries.length) {
          const checkRow = el("div", "ah-pill-row mt2");
          for (const [k, v] of entries) {
            const passed = v === true || (v && typeof v === "object" && v.ok === true);
            checkRow.appendChild(el("span", "mod-badge " + (passed ? "ok" : "danger"), `${k}: ${passed ? "PASS" : "FAIL"}`));
          }
          box.appendChild(checkRow);
        }
      }
      frag.appendChild(box);
    }

    // Create Delegation Link Form
    const createCard = el("div", "mod-card ta-card");
    const cHead = el("div", "mod-card-head");
    const cLeft = el("div");
    cLeft.append(
      el("h3", "", "Create Scoped Multi-Hop Delegation Link"),
      el("p", "hintline", "Attenuates authority monotonically: child scopes, channels, and expiry must be a strict subset of the delegator and workspace role ceiling.")
    );
    const refBtn = el("button", "ghost small", "Refresh chains");
    refBtn.type = "button";
    refBtn.addEventListener("click", () => void Promise.allSettled([loadAgents(), loadDelegations()]));
    cHead.append(cLeft, refBtn);

    const form = el("form", "ah-form");
    form.noValidate = true;

    const activeAgents = agents.filter((a) => !a.revoked_at);
    const g1 = el("div", "mod-form-grid");

    const delF = el("div", "field");
    const delL = el("label", "flabel", "Delegator agent");
    delL.htmlFor = "ta-del-from";
    const delSel = el("select");
    delSel.id = "ta-del-from";
    delSel.appendChild(new Option("Select delegator agent...", ""));
    for (const a of activeAgents) {
      delSel.appendChild(new Option(`${a.name || a.id} (${a.id})`, a.id || a.agent_id));
    }
    delF.append(delL, delSel);

    const toF = el("div", "field");
    const toL = el("label", "flabel", "Delegatee agent");
    toL.htmlFor = "ta-del-to";
    const toSel = el("select");
    toSel.id = "ta-del-to";
    toSel.appendChild(new Option("Select delegatee agent...", ""));
    for (const a of activeAgents) {
      toSel.appendChild(new Option(`${a.name || a.id} (${a.id})`, a.id || a.agent_id));
    }
    toF.append(toL, toSel);

    const parF = el("div", "field");
    const parL = el("label", "flabel", "Parent hop link (optional for Hop 1+)");
    parL.htmlFor = "ta-del-parent";
    const parSel = el("select");
    parSel.id = "ta-del-parent";
    parSel.appendChild(new Option("None (Hop 0 root delegation)", ""));
    for (const d of delegations.filter((x) => !x.revoked_at && x.link_hash)) {
      parSel.appendChild(new Option(`${d.delegator_id} -> ${d.delegatee_id} (${shortHash(d.link_hash, 10)})`, d.link_hash));
    }
    parF.append(parL, parSel);

    const expF = el("div", "field");
    const expL = el("label", "flabel", "Expires in (hours)");
    expL.htmlFor = "ta-del-hours";
    const expInp = el("input");
    expInp.id = "ta-del-hours";
    expInp.type = "number";
    expInp.min = "1";
    expInp.max = "2160";
    expInp.value = "24";
    expF.append(expL, expInp);

    g1.append(delF, toF, parF, expF);

    const g2 = el("div", "mod-form-grid");
    const scF = el("div", "field");
    const scL = el("label", "flabel", "Narrowed scopes (comma-separated)");
    scL.htmlFor = "ta-del-scopes";
    const scInp = el("input");
    scInp.id = "ta-del-scopes";
    scInp.value = "post.read, post.draft";
    scInp.placeholder = "post.read, post.draft";
    scF.append(scL, scInp);

    const chF = el("div", "field");
    const chL = el("label", "flabel", "Channel constraints (optional, comma-separated)");
    chL.htmlFor = "ta-del-chans";
    const chInp = el("input");
    chInp.id = "ta-del-chans";
    chInp.placeholder = "e.g. bluesky:@handle";
    chF.append(chL, chInp);
    g2.append(scF, chF);

    const errEl = el("p", "field-error");
    errEl.setAttribute("role", "alert");
    const subBtn = el("button", "btn small", "Sign delegation link");
    subBtn.type = "submit";

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      errEl.textContent = "";
      const delegatorId = delSel.value;
      const delegateeId = toSel.value;
      if (!delegatorId || !delegateeId) {
        errEl.textContent = "Choose both a delegator and a delegatee agent.";
        return;
      }
      if (delegatorId === delegateeId) {
        errEl.textContent = "Delegator and delegatee must be different agents.";
        return;
      }
      const scopes = cleanStr(scInp.value, 300).split(",").map((s) => s.trim()).filter(Boolean);
      if (!scopes.length) {
        errEl.textContent = "Provide at least one narrowed scope.";
        return;
      }
      const chans = cleanStr(chInp.value, 300).split(",").map((s) => s.trim()).filter(Boolean);
      const hours = Math.max(1, Math.min(2160, Number(expInp.value) || 24));
      const expiresAt = new Date(Date.now() + hours * 3600 * 1000).toISOString();
      const ws = activeWorkspaceId();

      subBtn.disabled = true;
      try {
        await hooks().beFetch("/api/trust/delegations", {
          method: "POST",
          body: JSON.stringify({
            ...(ws ? { workspace_id: ws } : {}),
            delegator_id: delegatorId,
            delegatee_id: delegateeId,
            parent_link_hash: parSel.value || null,
            scopes,
            channel_constraints: chans,
            expires_at: expiresAt,
          }),
        });
        notify("Signed multi-hop delegation link.");
        await loadDelegations();
      } catch (err) {
        errEl.textContent = err?.message || "Could not create delegation link.";
      } finally {
        if (subBtn.isConnected) subBtn.disabled = false;
      }
    });

    form.append(g1, g2, errEl, subBtn);
    createCard.append(cHead, form);
    frag.appendChild(createCard);

    // Delegation links list
    const listCard = el("div", "mod-card ta-card mt4");
    const lHead = el("div", "mod-card-head");
    lHead.append(
      el("h3", "", `Delegation Chains (${delegations.length})`),
      el("span", "meta-text", "Fail-closed 6-point verification: signature, link continuity, monotonic scopes, RBAC ceiling, expiry, revocation")
    );
    const listWrap = el("div", "list");
    if (!delegations.length) {
      const empty = el("div", "empty");
      empty.append(
        el("strong", "", "No delegation links recorded"),
        el("span", "", "Create a scoped delegation link above to authorize downstream subagents with narrowed scopes.")
      );
      listWrap.appendChild(empty);
    } else {
      for (const d of delegations) {
        const isRevoked = Boolean(d.revoked_at);
        const scopes = safeParseArray(d.scopes ?? d.scopes_json);
        const chans = safeParseArray(d.channel_constraints ?? d.channel_constraints_json);
        const row = el("div", "item" + (isRevoked ? " is-revoked" : ""));
        const main = el("div", "main");
        const top = el("div", "meta");
        top.append(
          el("strong", "", `${d.delegator_id} -> ${d.delegatee_id}`),
          el("span", "mod-badge accent", d.alg || "Ed25519"),
          el("span", "mod-badge " + (isRevoked ? "danger" : "ok"), isRevoked ? "Revoked" : "Active"),
          el("span", "au-meta-pill", d.parent_link_hash ? `Child of ${shortHash(d.parent_link_hash, 8)}` : "Root hop")
        );
        const pills = el("div", "ah-pill-row");
        for (const sc of scopes) pills.appendChild(el("span", "au-meta-pill", sc));
        for (const ch of chans) pills.appendChild(el("span", "mod-badge", `Channel: ${ch}`));
        const desc = el(
          "div",
          "desc",
          `Link hash: ${shortHash(d.link_hash, 16)} · Expires: ${formatDateTime(d.expires_at)}`
        );
        main.append(top, pills, desc);

        const acts = el("div", "acts");
        const verBtn = el("button", "ghost small", "Verify chain");
        verBtn.type = "button";
        verBtn.addEventListener("click", async () => {
          verBtn.disabled = true;
          const chain = buildAncestorChain(d);
          await verifyDelegationChain(chain, `${d.delegator_id} -> ${d.delegatee_id} (${chain.length} hop${chain.length === 1 ? "" : "s"})`);
          if (verBtn.isConnected) verBtn.disabled = false;
        });
        acts.appendChild(verBtn);
        row.append(main, acts);
        listWrap.appendChild(row);
      }
    }
    listCard.append(lHead, listWrap);
    frag.appendChild(listCard);

    container.replaceChildren(frag);
  }

  // ---------- 3. Immutable SHA-256 Evidence Ledger Tab ----------

  function renderEvidenceTab(container) {
    const frag = document.createDocumentFragment();

    const headCard = el("div", "mod-card ta-card");
    const hRow = el("div", "mod-card-head");
    const hLeft = el("div");
    hLeft.append(
      el("h3", "", "Immutable SHA-256 Hash-Chained Evidence Ledger"),
      el("p", "hintline", "Protected by SQLite BEFORE UPDATE / BEFORE DELETE triggers. Export offline compliance bundles verifiable by backend/scripts/verify-evidence-chain.cjs.")
    );

    const actionRow = el("div", "row");
    const verifyBtn = el("button", "btn small", "Verify Chain Integrity");
    verifyBtn.type = "button";
    verifyBtn.addEventListener("click", async () => {
      verifyBtn.disabled = true;
      try {
        const res = await hooks().beFetch("/api/trust/evidence/verify" + wsParams());
        const intact = Boolean(res?.valid ?? res?.intact ?? res?.ok);
        ledgerVerifyResult = {
          intact,
          count: Number(res?.checked ?? res?.count ?? res?.verified_count ?? evidenceRows.length) || 0,
          reason: res?.reason || res?.error || (intact ? "All sequence numbers, SHA-256 links, and Ed25519 signatures verified intact." : "Chain integrity violation detected."),
          corrupted_seq: res?.corrupted_seq ?? res?.chain_seq ?? null,
          checkedAt: new Date().toISOString(),
        };
        notify(intact ? "Evidence ledger chain verified intact." : "Evidence ledger integrity check FAILED.");
        renderTabPanel();
      } catch (err) {
        ledgerVerifyResult = {
          intact: false,
          count: 0,
          reason: err?.message || "Verification request failed.",
          corrupted_seq: null,
          checkedAt: new Date().toISOString(),
        };
        renderTabPanel();
      } finally {
        if (verifyBtn.isConnected) verifyBtn.disabled = false;
      }
    });

    const exportBtn = el("button", "ghost small", "Export Offline Compliance Bundle");
    exportBtn.type = "button";
    exportBtn.addEventListener("click", async () => {
      exportBtn.disabled = true;
      try {
        const res = await hooks().beFetch("/api/trust/evidence/export" + wsParams());
        const bundle = res?.bundle && typeof res.bundle === "object" ? res.bundle : res;
        const scopeSlug = String(bundle?.chain_scope || activeWorkspaceId() || "personal").replace(/[^a-z0-9_-]+/gi, "-");
        const day = new Date().toISOString().slice(0, 10);
        const filename = `omnisocial-evidence-bundle-${scopeSlug}-${day}.json`;
        downloadTextFile(filename, JSON.stringify(bundle, null, 2));
        lastExportCmd = `node backend/scripts/verify-evidence-chain.cjs ${filename}`;
        notify(`Exported ${filename} for offline verification.`);
        renderTabPanel();
      } catch (err) {
        notify("Could not export compliance bundle: " + (err?.message || "Server error."));
      } finally {
        if (exportBtn.isConnected) exportBtn.disabled = false;
      }
    });

    actionRow.append(verifyBtn, exportBtn);
    hRow.append(hLeft, actionRow);
    headCard.appendChild(hRow);

    if (ledgerVerifyResult) {
      const banner = el("div", "ta-verify-banner mb3");
      banner.dataset.state = ledgerVerifyResult.intact ? "ok" : "err";
      banner.setAttribute("role", "status");
      const top = el("div", "meta");
      top.append(
        el("span", "mod-badge " + (ledgerVerifyResult.intact ? "ok" : "danger"), ledgerVerifyResult.intact ? "CHAIN INTACT" : "TAMPER DETECTED"),
        el("span", "au-meta-pill", `${ledgerVerifyResult.count} record${ledgerVerifyResult.count === 1 ? "" : "s"} checked`),
        el("span", "meta-text", formatDateTime(ledgerVerifyResult.checkedAt))
      );
      if (ledgerVerifyResult.corrupted_seq != null) {
        top.appendChild(el("span", "mod-badge danger", `Corrupted seq #${ledgerVerifyResult.corrupted_seq}`));
      }
      banner.append(top, el("p", "desc mt2", ledgerVerifyResult.reason));
      headCard.appendChild(banner);
    }

    if (lastExportCmd) {
      const cmdBox = el("div", "dc-notice mb3");
      const cmdLeft = el("div");
      cmdLeft.append(
        el("strong", "", "Offline verifier command: "),
        el("code", "ah-uri-code", lastExportCmd)
      );
      const cpBtn = el("button", "ghost small", "Copy command");
      cpBtn.type = "button";
      cpBtn.addEventListener("click", () => copyText(lastExportCmd, cpBtn, "Verify command copied."));
      cmdBox.append(cmdLeft, cpBtn);
      headCard.appendChild(cmdBox);
    }

    // Filter controls
    const fRow = el("div", "mod-form-grid");
    const fAgent = el("input");
    fAgent.placeholder = "Filter by agent_id";
    fAgent.setAttribute("aria-label", "Filter evidence by agent ID");
    fAgent.value = evFilterAgent;
    const fAction = el("input");
    fAction.placeholder = "Filter by action_type (e.g. post.publish)";
    fAction.setAttribute("aria-label", "Filter evidence by action type");
    fAction.value = evFilterAction;
    const fTrace = el("input");
    fTrace.placeholder = "Filter by trace_id";
    fTrace.setAttribute("aria-label", "Filter evidence by trace ID");
    fTrace.value = evFilterTrace;
    const applyBtn = el("button", "ghost small", "Apply filters");
    applyBtn.type = "button";
    applyBtn.addEventListener("click", () => {
      evFilterAgent = cleanStr(fAgent.value, 120);
      evFilterAction = cleanStr(fAction.value, 120);
      evFilterTrace = cleanStr(fTrace.value, 120);
      void loadEvidence();
    });
    fRow.append(fAgent, fAction, fTrace, applyBtn);
    headCard.appendChild(fRow);
    frag.appendChild(headCard);

    // Ledger Table
    const tableCard = el("div", "mod-card ta-card mt4");
    const tHead = el("div", "mod-card-head");
    tHead.append(
      el("h3", "", `Evidence Records (${evidenceRows.length})`),
      el("span", "meta-text", "Canonical JSON -> SHA-256 hash chain -> Ed25519 signature")
    );

    if (!evidenceRows.length) {
      const empty = el("div", "empty");
      empty.append(
        el("strong", "", "No evidence records match these filters"),
        el("span", "", "Every trust-gated MCP, CLI, API v1, or publish action commits an immutable intent & outcome entry here.")
      );
      tableCard.append(tHead, empty);
    } else {
      const wrap = el("div", "mod-table-wrap");
      const table = el("table", "mod-table");
      const thead = document.createElement("thead");
      const hr = document.createElement("tr");
      for (const h of ["Seq", "Decision", "Action", "Agent", "Trace ID", "Record Hash", "Time", ""]) {
        hr.appendChild(el("th", "", h));
      }
      thead.appendChild(hr);
      const tbody = document.createElement("tbody");

      for (const rec of evidenceRows) {
        const tr = document.createElement("tr");
        const dec = String(rec.decision || "ALLOW").toUpperCase();
        const decCls = dec === "DENY" ? "danger" : dec === "HOLD" ? "warn" : "ok";

        tr.appendChild(el("td", "", `#${rec.chain_seq ?? rec.seq ?? "—"}`));

        const decTd = document.createElement("td");
        decTd.appendChild(el("span", "mod-badge " + decCls, dec));
        tr.appendChild(decTd);

        tr.appendChild(el("td", "", rec.action_type || "—"));
        tr.appendChild(el("td", "", rec.agent_id || "—"));

        const traceTd = document.createElement("td");
        traceTd.appendChild(el("code", "ah-mono-chip", shortHash(rec.trace_id, 12)));
        tr.appendChild(traceTd);

        const hashTd = document.createElement("td");
        hashTd.appendChild(el("code", "ah-mono-chip", shortHash(rec.record_hash, 14)));
        tr.appendChild(hashTd);

        tr.appendChild(el("td", "", formatDateTime(rec.timestamp_utc)));

        const actTd = document.createElement("td");
        const inspBtn = el("button", "ghost small", "Inspect");
        inspBtn.type = "button";
        inspBtn.addEventListener("click", () => {
          openDialog(
            `Evidence Record #${rec.chain_seq ?? rec.seq}`,
            `${rec.action_type || ""} · ${dec} · ${rec.alg || "Ed25519"}`,
            (body) => {
              const pre = el("pre", "mcp-snippet-box ah-response-pre");
              pre.tabIndex = 0;
              pre.appendChild(
                el(
                  "code",
                  "",
                  JSON.stringify(
                    {
                      chain_scope: rec.chain_scope,
                      chain_seq: rec.chain_seq,
                      trace_id: rec.trace_id,
                      agent_id: rec.agent_id,
                      action_type: rec.action_type,
                      decision: rec.decision,
                      alg: rec.alg,
                      key_id: rec.key_id,
                      prev_record_hash: rec.prev_record_hash,
                      record_hash: rec.record_hash,
                      authorization_proof_hash: rec.authorization_proof_hash,
                      signature: rec.signature,
                      timestamp_utc: rec.timestamp_utc,
                      intent: safeParseObj(rec.intent ?? rec.intent_json),
                      outcome: safeParseObj(rec.outcome ?? rec.outcome_json),
                    },
                    null,
                    2
                  )
                )
              );
              body.appendChild(pre);
            },
            inspBtn
          );
        });
        actTd.appendChild(inspBtn);
        tr.appendChild(actTd);

        tbody.appendChild(tr);
      }
      table.append(thead, tbody);
      wrap.appendChild(table);
      tableCard.append(tHead, wrap);
    }
    frag.appendChild(tableCard);

    container.replaceChildren(frag);
  }

  // ---------- 4. Structured Trace Viewer Tab ----------

  function renderTracesTab(container) {
    const frag = document.createDocumentFragment();

    const card = el("div", "mod-card ta-card");
    const head = el("div", "mod-card-head");
    const left = el("div");
    left.append(
      el("h3", "", `Structured Agent Traces (${traceSpans.length})`),
      el("p", "hintline", "Every MCP, API v1, and pipeline call records trace_id, latency, tokens, cost, confidence, and fail-closed gate decision.")
    );
    const refBtn = el("button", "ghost small", "Refresh traces");
    refBtn.type = "button";
    refBtn.addEventListener("click", () => void loadTraces());
    head.append(left, refBtn);
    card.appendChild(head);

    const fRow = el("div", "mod-form-grid mb4");
    const trInp = el("input");
    trInp.placeholder = "Filter by trace_id";
    trInp.setAttribute("aria-label", "Filter traces by trace ID");
    trInp.value = trFilterTrace;
    const agInp = el("input");
    agInp.placeholder = "Filter by agent_id";
    agInp.setAttribute("aria-label", "Filter traces by agent ID");
    agInp.value = trFilterAgent;
    const applyBtn = el("button", "ghost small", "Apply filters");
    applyBtn.type = "button";
    applyBtn.addEventListener("click", () => {
      trFilterTrace = cleanStr(trInp.value, 120);
      trFilterAgent = cleanStr(agInp.value, 120);
      void loadTraces();
    });
    fRow.append(trInp, agInp, applyBtn);
    card.appendChild(fRow);

    if (!traceSpans.length) {
      const empty = el("div", "empty");
      empty.append(
        el("strong", "", "No structured trace spans recorded yet"),
        el("span", "", "Invoke an MCP tool or Public API v1 write to inspect end-to-end latency, token budget, and trust gate spans.")
      );
      card.appendChild(empty);
    } else {
      const wrap = el("div", "mod-table-wrap");
      const table = el("table", "mod-table");
      const thead = document.createElement("thead");
      const hr = document.createElement("tr");
      for (const h of ["Trace ID", "Agent", "Step / Tool", "Gate / Status", "Latency", "Tokens (In/Out)", "Cost USD", "Started"]) {
        hr.appendChild(el("th", h === "Latency" || h === "Cost USD" ? "num" : "", h));
      }
      thead.appendChild(hr);
      const tbody = document.createElement("tbody");

      for (const sp of traceSpans) {
        const tr = document.createElement("tr");
        const st = String(sp.status || sp.decision || "success").toLowerCase();
        const stCls = st.includes("deny") || st.includes("fail") || st.includes("err")
          ? "danger"
          : st.includes("hold") || st.includes("warn")
            ? "warn"
            : "ok";
        const tools = safeParseArray(sp.tools_called ?? sp.tools_called_json);
        const lat = Number.isFinite(Number(sp.latency_ms)) ? `${Math.round(Number(sp.latency_ms))} ms` : "—";
        const inTok = Number.isFinite(Number(sp.input_tokens)) ? Number(sp.input_tokens) : 0;
        const outTok = Number.isFinite(Number(sp.output_tokens)) ? Number(sp.output_tokens) : 0;
        const cost = Number.isFinite(Number(sp.total_cost_usd)) ? `$${Number(sp.total_cost_usd).toFixed(4)}` : "$0.0000";

        const trTd = document.createElement("td");
        trTd.appendChild(el("code", "ah-mono-chip", shortHash(sp.trace_id, 12)));
        tr.appendChild(trTd);

        tr.appendChild(el("td", "", sp.agent_id || "—"));
        tr.appendChild(el("td", "", tools.length ? `${sp.step || "exec"} (${tools.join(", ")})` : String(sp.step || sp.model || "—")));

        const stTd = document.createElement("td");
        stTd.appendChild(el("span", "mod-badge " + stCls, String(sp.status || sp.decision || "ok").toUpperCase()));
        tr.appendChild(stTd);

        tr.appendChild(el("td", "num", lat));
        tr.appendChild(el("td", "", `${inTok} / ${outTok}`));
        tr.appendChild(el("td", "num", cost));
        tr.appendChild(el("td", "", formatDateTime(sp.started_at || sp.completed_at)));
        tbody.appendChild(tr);
      }
      table.append(thead, tbody);
      wrap.appendChild(table);
      card.appendChild(wrap);
    }

    frag.appendChild(card);
    container.replaceChildren(frag);
  }

  // ---------- 5. Team Console Shell (#s-team) ----------

  function renderTabPanel() {
    const body = document.getElementById("ta-tab-body");
    if (!body) return;
    document.querySelectorAll("[data-ta-tab]").forEach((btn) => {
      const on = btn.dataset.taTab === activeTab;
      btn.setAttribute("aria-selected", String(on));
      btn.tabIndex = on ? 0 : -1;
    });

    if (!isSignedIn()) {
      const notice = el("div", "dc-notice");
      notice.appendChild(
        el("span", "", "Sign in to your workspace server in Settings to manage Ed25519 agent identities, delegation chains, SHA-256 evidence records, and traces.")
      );
      const goBtn = el("button", "btn small", "Open Settings sign-in");
      goBtn.type = "button";
      goBtn.addEventListener("click", () => hooks()?.openSettings?.(true));
      notice.appendChild(goBtn);
      body.replaceChildren(notice);
      return;
    }

    if (activeTab === "agents") renderAgentsTab(body);
    else if (activeTab === "delegations") renderDelegationsTab(body);
    else if (activeTab === "evidence") renderEvidenceTab(body);
    else renderTracesTab(body);
  }

  function selectTab(next) {
    const valid = ["agents", "delegations", "evidence", "traces"];
    activeTab = valid.includes(next) ? next : "agents";
    renderTabPanel();
    if (!isSignedIn()) return;
    if (activeTab === "agents") void loadAgents();
    else if (activeTab === "delegations") void Promise.allSettled([loadAgents(), loadDelegations()]);
    else if (activeTab === "evidence") void loadEvidence();
    else void loadTraces();
  }

  function mountTeamTrustConsole() {
    const sharedPanel = document.getElementById("team-shared-panel");
    if (!sharedPanel || document.getElementById("ta-team-console")) return;

    const section = el("section", "panel ta-console mt6");
    section.id = "ta-team-console";
    section.setAttribute("aria-labelledby", "ta-console-title");

    const head = el("div", "dc-head");
    const left = el("div");
    const h2 = el("h2", "", "Zero-Trust Agentic Governance & Immutable Evidence Ledger");
    h2.id = "ta-console-title";
    left.append(
      h2,
      el("p", "sub", "Manage Ed25519/ECDSA-P256 agent identities, penalty trust scores, multi-hop delegation chains, tamper-evident SHA-256 evidence records, and execution traces.")
    );
    const badges = el("div", "dc-badges");
    badges.append(
      el("span", "mod-badge ok", "Fail-Closed Gate"),
      el("span", "mod-badge accent", "Ed25519 + SHA-256")
    );
    head.append(left, badges);

    const tabs = el("div", "mod-tabs ta-tabs");
    tabs.setAttribute("role", "tablist");
    tabs.setAttribute("aria-label", "Trust and Audit console tabs");
    for (const [id, label] of [
      ["agents", "Agent Identities"],
      ["delegations", "Delegation Chains"],
      ["evidence", "Evidence Ledger"],
      ["traces", "Structured Traces"],
    ]) {
      const btn = el("button", "", label);
      btn.type = "button";
      btn.setAttribute("role", "tab");
      btn.dataset.taTab = id;
      btn.setAttribute("aria-selected", String(activeTab === id));
      btn.tabIndex = activeTab === id ? 0 : -1;
      btn.addEventListener("click", () => selectTab(id));
      tabs.appendChild(btn);
    }

    const body = el("div", "ta-tab-body");
    body.id = "ta-tab-body";
    body.setAttribute("role", "tabpanel");

    section.append(head, tabs, body);
    sharedPanel.appendChild(section);
    renderTabPanel();
  }

  // ---------- 6. Queue HITL Trust & Evidence Drawer (#s-queue) ----------

  function isHitlRelevantPost(p) {
    if (!p) return false;
    const method = String(p.creation_method || "ui").toLowerCase();
    return p.status === "review" || NON_UI_METHODS.has(method);
  }

  function canPromotePost(p) {
    if (!p) return false;
    if (!p.workspace_id) return true;
    const role = hooks()?.workspaceRole?.(p.workspace_id) || "";
    return role === "owner" || role === "admin";
  }

  async function applyHitlPostDecision(post, nextStatus) {
    if (!post) return false;
    if (post.workspace_id && post.server_id) {
      if (!isSignedIn() || !hooks()?.beFetch) {
        notify("Sign in to update team post approval status.");
        return false;
      }
      if (nextStatus === "ready" && !canPromotePost(post)) {
        notify("Only workspace admins or owners can approve a team post to Ready.");
        return false;
      }
      await hooks().beFetch("/api/posts/" + encodeURIComponent(String(post.server_id)), {
        method: "PUT",
        body: JSON.stringify({ status: nextStatus }),
      });
      await hooks().reloadTeamPosts?.();
      hooks().renderPosts?.();
      hooks().renderCal?.();
      hooks().renderDash?.();
      notify(nextStatus === "ready" ? "Post approved and moved to Ready (not yet published)." : "Requested changes — post returned to Draft.");
      return true;
    }

    // Personal local post
    const all = hooks()?.getPosts?.() || [];
    const target = all.find((x) => String(x.id) === String(post.id));
    if (!target) return false;
    target.status = nextStatus;
    hooks()?.savePersonalPosts?.();
    hooks()?.renderPosts?.();
    hooks()?.renderCal?.();
    hooks()?.renderDash?.();
    notify(nextStatus === "ready" ? "Draft marked Ready (not yet published)." : "Post returned to Draft.");
    return true;
  }

  async function openHitlDrawer(post, opener) {
    const targetPost = post || (hooks()?.getPosts?.() || []).find(isHitlRelevantPost) || null;
    const title = targetPost ? "HITL Trust & Approval Review" : "HITL Agent Trust Queue";
    const sub = targetPost
      ? `${targetPost.platform || "Post"}${targetPost.account ? " · " + targetPost.account : ""} · ${targetPost.date || "Undated"} ${targetPost.time || ""} (${targetPost.timezone || "Asia/Karachi"})`
      : "Review agent-submitted drafts, verify trust scores, and inspect SHA-256 evidence records before promoting to Ready.";

    openDialog(
      title,
      sub,
      (body) => {
        const frag = document.createDocumentFragment();

        if (!targetPost) {
          const empty = el("div", "empty");
          empty.append(
            el("strong", "", "No posts awaiting HITL approval right now"),
            el("span", "", "Posts created by MCP agents, CLI, RSS feeds, or teammates in 'In review' status appear here for trust-verified approval.")
          );
          frag.appendChild(empty);
        } else {
          // Blast-radius & destination summary
          const metaCard = el("div", "mod-card ta-hitl-section");
          const topMeta = el("div", "meta mb2");
          topMeta.append(
            el("span", "badge " + (targetPost.status || "draft"), hooks()?.statusLabel?.(targetPost.status) || targetPost.status || "Draft"),
            el("span", "mod-badge accent", `Origin: ${String(targetPost.creation_method || "ui").toUpperCase()}`)
          );
          if (targetPost.workspace_id) {
            topMeta.appendChild(el("span", "mod-badge", targetPost.workspace_name ? `Workspace: ${targetPost.workspace_name}` : `Workspace #${targetPost.workspace_id}`));
          }
          const caption = hooks()?.effectiveVariant?.(targetPost) || targetPost.text || "(No caption text)";
          metaCard.append(
            topMeta,
            el("p", "ta-hitl-caption", caption),
            el(
              "p",
              "hintline mt2",
              "Consequence: Approving moves this post to Ready for scheduled dispatch (Ready != Posted). Requesting changes returns it to Draft with zero external publish."
            )
          );
          frag.appendChild(metaCard);

          // Live Trust & Evidence context container (hydrated asynchronously if signed in)
          const auditBox = el("div", "mod-card ta-hitl-section");
          auditBox.appendChild(el("h3", "ta-hitl-subhead", "Agent Trust & Evidence Trail"));
          const auditContent = el("div", "ta-hitl-audit-content");
          if (!isSignedIn()) {
            auditContent.appendChild(el("p", "meta-text", "Sign in to load live Ed25519 trust scores, evidence ledger rows, and execution traces."));
          } else {
            auditContent.appendChild(el("p", "meta-text", "Loading workspace trust scores & recent evidence..."));
            void (async () => {
              const [agRes, evRes, trRes] = await Promise.allSettled([
                hooks().beFetch("/api/trust/agents" + wsParams()),
                hooks().beFetch("/api/trust/evidence" + wsParams({ limit: 8 })),
                hooks().beFetch("/api/trust/traces" + wsParams({ limit: 5 })),
              ]);
              if (!auditContent.isConnected) return;
              const aFrag = document.createDocumentFragment();
              const agList = agRes.status === "fulfilled" && Array.isArray(agRes.value?.agents) ? agRes.value.agents : [];
              const evList = evRes.status === "fulfilled" && Array.isArray(evRes.value?.records || evRes.value?.evidence)
                ? (evRes.value.records || evRes.value.evidence)
                : [];
              const trList = trRes.status === "fulfilled" && Array.isArray(trRes.value?.traces || trRes.value?.spans)
                ? (trRes.value.traces || trRes.value.spans)
                : [];

              if (agList.length) {
                const agRow = el("div", "ah-pill-row mb2");
                for (const a of agList.slice(0, 4)) {
                  const chip = el("span", "ta-agent-mini");
                  chip.append(el("span", "", a.name || a.id), createTrustBadge(a.trust, a.revoked_at));
                  agRow.appendChild(chip);
                }
                aFrag.appendChild(agRow);
              }

              if (evList.length) {
                const evHead = el("p", "flabel mt2", "Recent SHA-256 Evidence Records");
                aFrag.appendChild(evHead);
                const ul = el("ul", "mod-timeline");
                for (const rec of evList.slice(0, 4)) {
                  const li = document.createElement("li");
                  li.append(
                    el("div", "mod-timeline-meta", `#${rec.chain_seq ?? rec.seq} · ${rec.action_type} · ${String(rec.decision || "ALLOW").toUpperCase()} · ${formatDateTime(rec.timestamp_utc)}`),
                    el("div", "desc", `Agent: ${rec.agent_id} · Hash: ${shortHash(rec.record_hash, 16)}`)
                  );
                  ul.appendChild(li);
                }
                aFrag.appendChild(ul);
              } else {
                aFrag.appendChild(el("p", "meta-text", "No recent evidence records for this workspace yet."));
              }

              if (trList.length) {
                const lastTrace = trList[0];
                aFrag.appendChild(
                  el(
                    "p",
                    "hintline mt2",
                    `Latest trace ${shortHash(lastTrace.trace_id, 12)}: ${Math.round(Number(lastTrace.latency_ms) || 0)} ms · ${Number(lastTrace.input_tokens) || 0}/${Number(lastTrace.output_tokens) || 0} tokens · $${Number(lastTrace.total_cost_usd || 0).toFixed(4)}`
                  )
                );
              }
              auditContent.replaceChildren(aFrag);
            })();
          }
          auditBox.appendChild(auditContent);
          frag.appendChild(auditBox);

          // HITL Decision buttons
          const actRow = el("div", "row");
          const canApprove = canPromotePost(targetPost);
          const approveBtn = el("button", "btn small", "Approve -> Ready");
          approveBtn.type = "button";
          approveBtn.disabled = !canApprove || targetPost.status === "posted";
          if (!canApprove) approveBtn.title = "Only workspace admins or owners can approve team posts to Ready";
          approveBtn.addEventListener("click", async () => {
            approveBtn.disabled = true;
            try {
              const ok = await applyHitlPostDecision(targetPost, "ready");
              if (ok) closeDialog();
            } catch (err) {
              notify("Approval failed: " + (err?.message || "Server error."));
            } finally {
              if (approveBtn.isConnected) approveBtn.disabled = false;
            }
          });

          const changesBtn = el("button", "ghost small", "Request changes -> Draft");
          changesBtn.type = "button";
          changesBtn.disabled = targetPost.status === "posted";
          changesBtn.addEventListener("click", async () => {
            changesBtn.disabled = true;
            try {
              const ok = await applyHitlPostDecision(targetPost, "draft");
              if (ok) closeDialog();
            } catch (err) {
              notify("Could not return post to Draft: " + (err?.message || "Server error."));
            } finally {
              if (changesBtn.isConnected) changesBtn.disabled = false;
            }
          });

          const consoleBtn = el("button", "ghost small", "Open Team Trust Console");
          consoleBtn.type = "button";
          consoleBtn.addEventListener("click", () => {
            closeDialog();
            openTrustConsole("evidence");
          });

          actRow.append(approveBtn, changesBtn, consoleBtn);
          frag.appendChild(actRow);
        }

        body.appendChild(frag);
      },
      opener,
      "ta-hitl-dialog"
    );
  }

  function enhanceQueueHitl() {
    const postsList = document.getElementById("posts");
    if (!postsList || queueMutationGuard) return;
    queueMutationGuard = true;
    try {
      const allPosts = hooks()?.getPosts?.() || [];
      const byId = new Map(allPosts.map((p) => [String(p.id), p]));
      const hitlCount = allPosts.filter(isHitlRelevantPost).length;

      // Mount / update compact Queue HITL Trust Bar above #posts
      let bar = document.getElementById("ta-queue-hitl-bar");
      if (!bar) {
        bar = el("div", "dc-notice ta-queue-bar");
        bar.id = "ta-queue-hitl-bar";
        postsList.before(bar);
      }
      const showBar = hitlCount > 0 || isSignedIn();
      bar.hidden = !showBar;
      if (showBar) {
        const bFrag = document.createDocumentFragment();
        const msg = el(
          "span",
          "",
          hitlCount > 0
            ? `HITL Trust Gate: ${hitlCount} post${hitlCount === 1 ? "" : "s"} in review or created by external agents/automations.`
            : "HITL Trust Gate active: inspect Ed25519 agent trust scores & SHA-256 evidence records before publishing."
        );
        const acts = el("div", "row");
        const drawerBtn = el("button", "ghost small", "HITL Trust Drawer");
        drawerBtn.type = "button";
        drawerBtn.addEventListener("click", () => void openHitlDrawer(null, drawerBtn));
        const ledgerBtn = el("button", "ghost small", "Evidence Ledger");
        ledgerBtn.type = "button";
        ledgerBtn.addEventListener("click", () => openTrustConsole("evidence"));
        acts.append(drawerBtn, ledgerBtn);
        bFrag.append(msg, acts);
        bar.replaceChildren(bFrag);
      }

      // Attach compact "Inspect trust" button on review / agent-created posts
      postsList.querySelectorAll(".item[data-post-id]").forEach((row) => {
        const p = byId.get(row.dataset.postId);
        if (!p || !isHitlRelevantPost(p)) return;
        const acts = row.querySelector(".acts");
        if (!acts || acts.querySelector(".ta-inspect-btn")) return;
        const btn = el("button", "ghost small ta-inspect-btn", "Inspect trust");
        btn.type = "button";
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          void openHitlDrawer(p, btn);
        });
        acts.appendChild(btn);
      });
    } finally {
      queueMutationGuard = false;
    }
  }

  function openTrustConsole(tab = "agents") {
    hooks()?.openSection?.("team");
    mountTeamTrustConsole();
    selectTab(tab);
    requestAnimationFrame(() => {
      document.getElementById("ta-team-console")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  // ---------- 7. Boot & Lifecycle ----------

  function boot() {
    if (booted) return;
    if (!document.getElementById("s-team") && !document.getElementById("s-queue")) return;
    booted = true;

    mountTeamTrustConsole();
    enhanceQueueHitl();

    const postsList = document.getElementById("posts");
    if (postsList && typeof MutationObserver === "function") {
      new MutationObserver(() => enhanceQueueHitl()).observe(postsList, { childList: true });
    }

    const teamSec = document.getElementById("s-team");
    if (teamSec && typeof MutationObserver === "function") {
      new MutationObserver(() => {
        if (teamSec.classList.contains("active")) {
          mountTeamTrustConsole();
          if (isSignedIn()) void refreshAll();
          else renderTabPanel();
        }
      }).observe(teamSec, { attributes: true, attributeFilter: ["class"] });
    }

    const queueSec = document.getElementById("s-queue");
    if (queueSec && typeof MutationObserver === "function") {
      new MutationObserver(() => {
        if (queueSec.classList.contains("active")) enhanceQueueHitl();
      }).observe(queueSec, { attributes: true, attributeFilter: ["class"] });
    }

    if (isSignedIn()) {
      void loadAgents();
    }

    if (typeof window !== "undefined") {
      window.addEventListener("pagehide", clearEphemeralSecrets);
    }
  }

  window.OmniTrustAudit = Object.freeze({
    init: boot,
    openTrustConsole,
    openHitlDrawer,
    selectTab,
    refreshAll,
    loadAgents,
    loadDelegations,
    loadEvidence,
    loadTraces,
    normalizeTrust,
    clearEphemeralSecrets,
  });

  if (typeof window !== "undefined") {
    window.addEventListener("omni:app-hooks-ready", () => {
      boot();
      enhanceQueueHitl();
      if (isSignedIn()) void loadAgents();
      renderTabPanel();
    });
  }
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", boot, { once: true });
    } else {
      boot();
    }
  }
})();
