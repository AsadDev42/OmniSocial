/* OmniSocial Phase 2 AI Agents, MCP, CLI, Scoped API Keys, OAuth2/Relays & Public API v1 Hub
   (window.OmniAgentsHub).
   Mounted cleanly into #s-campaigns (#camp-pane-mcp) & #s-settings (.settings-layout) with zero bytes
   added to index.html.
   Strict Zero-CDN CSP: pure DOM construction, class/data-attribute styling, addEventListener bindings,
   zero external CDN URLs, and zero browser-storage secret persistence (one-time API keys & relay tokens
   stay strictly in memory until dismissed). */
(() => {
  "use strict";

  const CONTROL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g;

  const API_SCOPES = Object.freeze([
    { id: "post.read", label: "Read posts & queue", defaultOn: true, tier: "read" },
    { id: "post.draft", label: "Create & edit drafts", defaultOn: true, tier: "write" },
    { id: "post.review", label: "Submit posts for HITL review", defaultOn: true, tier: "write" },
    { id: "post.ready", label: "Promote posts to Ready (requires HIGH trust)", defaultOn: false, tier: "elevated" },
    { id: "post.publish", label: "Trigger direct publish (requires HIGH trust + owner opt-in)", defaultOn: false, tier: "elevated" },
    { id: "channel.read", label: "Read channels, schemas & slots", defaultOn: true, tier: "read" },
    { id: "analytics.read", label: "Read analytics & posting streak", defaultOn: true, tier: "read" },
    { id: "queue.read", label: "Read publish & workflow queue", defaultOn: true, tier: "read" },
    { id: "slot.read", label: "Read open channel time slots", defaultOn: true, tier: "read" },
    { id: "rss.write", label: "Manage & poll RSS auto-post feeds", defaultOn: false, tier: "write" },
    { id: "webhook.write", label: "Manage outbound webhooks", defaultOn: false, tier: "write" },
    { id: "shortlink.write", label: "Create & manage shortlinks", defaultOn: false, tier: "write" },
    { id: "trust.read", label: "Read trust scores, ledger & traces", defaultOn: true, tier: "read" },
    { id: "mcp.read", label: "Invoke read-only MCP tools", defaultOn: true, tier: "read" },
    { id: "mcp.write", label: "Invoke write MCP tools", defaultOn: true, tier: "write" },
  ]);

  const MCP_WIDGETS = Object.freeze([
    { uri: "ui://omni/calendar", title: "Calendar & Slots", desc: "Interactive upcoming schedule & open slot viewer (sandboxed, zero CDN)." },
    { uri: "ui://omni/composer", title: "Composer Preview", desc: "Channel limit & platform_meta validator card inside MCP Apps hosts." },
    { uri: "ui://omni/analytics", title: "Analytics & Streak", desc: "Honest follower/reach metrics (unknowns stay —) and posting streak widget." },
    { uri: "ui://omni/trust-ledger", title: "Trust & Evidence Ledger", desc: "Live penalty trust score badge & SHA-256 evidence chain verification view." },
  ]);

  const FALLBACK_V1_ENDPOINTS = Object.freeze([
    { method: "GET", path: "/api/v1/openapi.json", summary: "Fetch live OpenAPI 3.1 manifest" },
    { method: "GET", path: "/api/v1/channels", summary: "List 27-channel catalog & schemas" },
    { method: "GET", path: "/api/v1/connections", summary: "List active direct connections (secrets redacted)" },
    { method: "GET", path: "/api/v1/posts", summary: "List workspace posts" },
    {
      method: "POST",
      path: "/api/v1/posts",
      summary: "Create a draft or review post with platform_meta",
      sampleBody: {
        platform: "Bluesky",
        account: "@you.bsky.social",
        text: "Drafted via OmniSocial Public API v1",
        status: "draft",
        timezone: "UTC",
        platform_meta: { langs: ["en"] },
      },
    },
    {
      method: "POST",
      path: "/api/v1/slots/find-next",
      summary: "Find next open channel time slot",
      sampleBody: { channel_key: "bluesky", timezone: "UTC", lookahead_days: 14 },
    },
    { method: "GET", path: "/api/v1/customers", summary: "List agency client groups" },
    { method: "GET", path: "/api/v1/channel-sets", summary: "List reusable channel sets" },
    { method: "GET", path: "/api/v1/signatures", summary: "List synced post signatures" },
    { method: "GET", path: "/api/v1/tags", summary: "List color tags" },
    { method: "GET", path: "/api/v1/rss-feeds", summary: "List RSS auto-post feeds" },
    { method: "GET", path: "/api/v1/webhooks", summary: "List outbound webhooks" },
    { method: "GET", path: "/api/v1/short-links", summary: "List /r/:slug shortlinks" },
    { method: "GET", path: "/api/v1/analytics/summary", summary: "Get latest analytics summary" },
    { method: "GET", path: "/api/v1/posts/streak", summary: "Get server-synced posting streak" },
    { method: "GET", path: "/api/v1/trust/agents", summary: "List Ed25519 agent identities & scores" },
    { method: "GET", path: "/api/v1/trust/evidence", summary: "Inspect SHA-256 evidence ledger" },
    { method: "GET", path: "/api/v1/trust/traces", summary: "Inspect structured trace spans" },
    {
      method: "POST",
      path: "/api/v1/mcp/invoke",
      summary: "Invoke an MCP tool over REST",
      sampleBody: { tool: "list_posts", arguments: { status: "draft", limit: 10 } },
    },
  ]);

  const AGENT_SKILL_MARKDOWN = [
    "---",
    "name: omnisocial-agent",
    "description: Draft, validate, schedule, and audit social posts in OmniSocial via MCP, CLI, or Public API v1.",
    "---",
    "",
    "# OmniSocial Agent Skill",
    "",
    "## Hard Guardrails (Non-Negotiable)",
    "1. **Schema-First Validation:** Always call `get_platform_schema` (or `omni channels:schema <platform>`) before drafting so `platform_meta` and weighted character limits are valid.",
    "2. **Human-in-the-Loop Default:** Create posts in `draft` or `review` status unless the workspace owner explicitly enabled `HIGH` (`>= 0.90`) trust auto-scheduling for Tier-1 direct channels. `Ready != Posted`.",
    "3. **Honest Metrics Only:** Never invent follower counts, impressions, clicks, or ad spend. Unknown metrics must remain `—`.",
    "4. **Zero Secret Persistence:** Read `OMNI_API_KEY` from environment variables only. Never hardcode tokens or Ed25519 private keys in prompts, repo files, or browser storage.",
    "",
    "## Standard Workflow",
    "1. Inspect connected channels: `list_connections` / `omni channels:list`.",
    "2. Check schema & find next open slot: `get_platform_schema` + `find_next_slot` / `omni slots:next --channel bluesky`.",
    "3. Draft post with valid `platform_meta`: `create_post` / `omni posts:schedule --status review`.",
    "4. Verify trust & audit trail: `get_agent_trust_status` / `omni trust:verify-evidence`.",
  ].join("\n");

  const DOCKER_COMPOSE_SNIPPET = [
    "# 1-command $0 self-hosted OmniSocial (64-128 MB Alpine, SQLite WAL)",
    "docker compose up -d",
    "",
    "# Verify health & MCP Streamable HTTP endpoint:",
    "curl -s http://127.0.0.1:3000/health",
    "curl -s http://127.0.0.1:3000/api/v1/openapi.json | head -c 240",
  ].join("\n");

  // Module runtime state (never persisted to localStorage/sessionStorage for secrets)
  let booted = false;
  let activeSubTab = "clients"; // clients | keys | oauth | tester
  let transportMode = "http"; // http | stdio
  let clientFilter = "all";
  let serverUrlOverride = "";
  let stdioScriptPath = "backend/mcp-server.js";
  let stdioUserId = "";

  // Server data (in-memory only)
  let apiKeys = [];
  let apiKeysLoaded = false;
  let oauthApps = [];
  let mcpRelays = [];
  let oauthLoaded = false;
  let openApiSpec = null;
  let openApiLoadedFor = "";
  let v1Endpoints = FALLBACK_V1_ENDPOINTS.slice();

  // Strictly in-memory one-time secret callouts (NEVER written to browser storage or data-* attributes)
  let pendingApiKeyReveal = null; // { secret, name, prefix, agentId }
  let pendingRelayReveal = null; // { token, label, targetUrl }

  // API v1 Tester state (in-memory only)
  let selectedEndpointIdx = 0;
  let testerChannelSlug = "";
  let testerBodyText = "";
  let testerCustomKey = ""; // password input, strictly memory-only
  let testerResponse = null; // { status, ok, ms, headersSummary, bodyText }
  let testerBusy = false;

  let mcpPaneObserver = null;
  let campaignsObserver = null;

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

  function wsQuery(prefix = "?") {
    const ws = activeWorkspaceId();
    return ws ? `${prefix}workspace_id=${encodeURIComponent(String(ws))}` : "";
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

  function safeServerUrl(raw) {
    const candidate = String(raw || "").trim().replace(/\/+$/, "");
    if (!candidate) return "";
    try {
      const u = new URL(candidate);
      const isLocal = u.protocol === "http:" && ["localhost", "127.0.0.1"].includes(u.hostname);
      if ((u.protocol !== "https:" && !isLocal) || u.username || u.password || u.search || u.hash) return "";
      return u.origin + (u.pathname === "/" ? "" : u.pathname.replace(/\/+$/, ""));
    } catch {
      return "";
    }
  }

  function effectiveServerUrl() {
    const custom = safeServerUrl(serverUrlOverride);
    if (custom) return custom;
    const fromBackend = safeServerUrl(hooks()?.getBackend?.()?.url || "");
    if (fromBackend) return fromBackend;
    if (typeof location !== "undefined" && /^https?:$/.test(location.protocol)) {
      const fromLoc = safeServerUrl(location.origin);
      if (fromLoc && !fromLoc.endsWith("github.io")) return fromLoc;
    }
    return "http://127.0.0.1:3000";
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

  function copyText(text, btn, okMsg) {
    const finish = () => {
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
      navigator.clipboard.writeText(String(text || "")).then(finish).catch(() => {
        notify("Could not access clipboard. Select and copy manually.");
      });
    } else {
      notify("Clipboard unavailable in this browser context.");
    }
  }

  function shellQuote(val) {
    return /[^A-Za-z0-9_./:-]/.test(val) ? JSON.stringify(val) : val;
  }

  function clearEphemeralSecrets() {
    pendingApiKeyReveal = null;
    pendingRelayReveal = null;
    testerCustomKey = "";
  }

  // ---------- 1. MCP Clients (10 clients), CLI, Skill & Docker Snippet Builders ----------

  function buildClientConfigs() {
    const base = effectiveServerUrl();
    const mcpUrl = `${base}/api/mcp`;
    const sseUrl = `${base}/api/mcp/sse`;
    const scriptPath = cleanStr(stdioScriptPath, 240) || "backend/mcp-server.js";
    const rawUid = String(stdioUserId || "").trim();
    const validUid = /^\d+$/.test(rawUid) && Number(rawUid) >= 1 && Number(rawUid) <= 1000000000 ? rawUid : "<YOUR_USER_ID>";
    const isHttp = transportMode === "http";

    const httpJson = JSON.stringify({
      mcpServers: {
        omnisocial: {
          type: "streamable-http",
          url: mcpUrl,
          headers: {
            Authorization: "Bearer ${OMNI_API_KEY}",
          },
        },
      },
    }, null, 2);

    const stdioJson = JSON.stringify({
      mcpServers: {
        omnisocial: {
          command: "node",
          args: [scriptPath],
          env: {
            OMNI_USER_ID: validUid,
          },
        },
      },
    }, null, 2);

    const typedStdioJson = JSON.stringify({
      mcpServers: {
        omnisocial: {
          type: "stdio",
          command: "node",
          args: [scriptPath],
          env: {
            OMNI_USER_ID: validUid,
          },
        },
      },
    }, null, 2);

    const claudeDesktopHttp = JSON.stringify({
      mcpServers: {
        omnisocial: {
          command: "npx",
          args: [
            "-y",
            "mcp-remote",
            mcpUrl,
            "--header",
            "Authorization: Bearer ${OMNI_API_KEY}",
          ],
        },
      },
    }, null, 2);

    const codexHttpToml = [
      "[mcp_servers.omnisocial]",
      `url = ${JSON.stringify(mcpUrl)}`,
      'bearer_token_env_var = "OMNI_API_KEY"',
    ].join("\n");

    const codexStdioToml = [
      "[mcp_servers.omnisocial]",
      'command = "node"',
      `args = [${JSON.stringify(scriptPath)}]`,
      "",
      "[mcp_servers.omnisocial.env]",
      `OMNI_USER_ID = ${JSON.stringify(validUid)}`,
    ].join("\n");

    const geminiHttpJson = JSON.stringify({
      mcpServers: {
        omnisocial: {
          httpUrl: mcpUrl,
          headers: {
            Authorization: "Bearer ${OMNI_API_KEY}",
          },
        },
      },
    }, null, 2);

    const vscodeHttpJson = JSON.stringify({
      inputs: [
        {
          id: "omniApiKey",
          type: "promptString",
          description: "OmniSocial scoped workspace API key (omni_live_...)",
          password: true,
        },
      ],
      servers: {
        omnisocial: {
          type: "http",
          url: mcpUrl,
          headers: {
            Authorization: "Bearer ${input:omniApiKey}",
          },
        },
      },
    }, null, 2);

    const vscodeStdioJson = JSON.stringify({
      servers: {
        omnisocial: {
          type: "stdio",
          command: "node",
          args: [scriptPath],
          env: {
            OMNI_USER_ID: validUid,
          },
        },
      },
    }, null, 2);

    const windsurfHttpJson = JSON.stringify({
      mcpServers: {
        omnisocial: {
          serverUrl: mcpUrl,
          headers: {
            Authorization: "Bearer ${OMNI_API_KEY}",
          },
        },
      },
    }, null, 2);

    const chatgptOAuthSnippet = [
      "# ChatGPT / Remote MCP OAuth2 DCR Connector",
      `MCP Server URL: ${mcpUrl}`,
      `OAuth Metadata: ${base}/.well-known/oauth-authorization-server`,
      `Protected Resource: ${base}/.well-known/oauth-protected-resource`,
      `Dynamic Client Registration (RFC 7591): ${base}/api/oauth/register`,
      "",
      "# Approve the connector in the OAuth2 Approved Apps tab after first sign-in.",
    ].join("\n");

    const customHttpCurl = [
      "# 1. Initialize Streamable HTTP MCP session (JSON-RPC 2.0)",
      `curl -s -X POST ${shellQuote(mcpUrl)} \\`,
      '  -H "Authorization: Bearer ${OMNI_API_KEY}" \\',
      '  -H "Content-Type: application/json" \\',
      '  -H "Accept: application/json, text/event-stream" \\',
      '  -d \'{"jsonrpc":"2.0","id":1,"method":"tools/list"}\'',
      "",
      `# 2. Legacy SSE stream fallback: GET ${sseUrl}`,
      "# 3. MCP Apps UI widgets: resources/list -> ui://omni/{calendar,composer,analytics,trust-ledger}",
    ].join("\n");

    return [
      {
        id: "claude-desktop",
        label: "Claude Desktop",
        target: "claude_desktop_config.json",
        badge: isHttp ? "Streamable HTTP" : "Local stdio",
        badgeCls: "ok",
        desc: "Connect Claude Desktop to all 26 OmniSocial MCP tools and 4 ui:// widgets.",
        snippet: isHttp ? claudeDesktopHttp : stdioJson,
        note: "Set OMNI_API_KEY in your shell/launch environment. Never commit real keys.",
      },
      {
        id: "claude-code",
        label: "Claude Code",
        target: "claude mcp add · .mcp.json",
        badge: isHttp ? "HTTP CLI" : "Local stdio",
        badgeCls: "ok",
        desc: "Add OmniSocial directly from your terminal in Claude Code with scoped bearer auth.",
        snippet: isHttp
          ? `claude mcp add --transport http omnisocial ${shellQuote(mcpUrl)} --header "Authorization: Bearer \${OMNI_API_KEY}"`
          : `claude mcp add omnisocial -e OMNI_USER_ID=${validUid} -- node ${shellQuote(scriptPath)}`,
        note: "Every write tool passes through the Ed25519 Trust Gate and SHA-256 Evidence Ledger.",
      },
      {
        id: "cursor",
        label: "Cursor",
        target: ".cursor/mcp.json",
        badge: isHttp ? "Streamable HTTP" : "Local stdio",
        badgeCls: "ok",
        desc: "Drop into .cursor/mcp.json so Cursor agents can check channel schemas, slots, and drafts.",
        snippet: isHttp ? httpJson : typedStdioJson,
        note: "Keep .cursor/mcp.json free of hardcoded tokens; reference ${OMNI_API_KEY}.",
      },
      {
        id: "codex",
        label: "OpenAI Codex",
        target: "~/.codex/config.toml",
        badge: isHttp ? "Streamable HTTP" : "Local stdio",
        badgeCls: "accent",
        desc: "Register OmniSocial in Codex CLI using TOML with env-based bearer token lookup.",
        snippet: isHttp ? codexHttpToml : codexStdioToml,
        note: "Uses bearer_token_env_var so your key never lives in ~/.codex/config.toml.",
      },
      {
        id: "antigravity",
        label: "Antigravity",
        target: "mcp.json",
        badge: isHttp ? "Streamable HTTP" : "Local stdio",
        badgeCls: "ok",
        desc: "Connect Antigravity agents to OmniSocial with zero external cloud relay.",
        snippet: isHttp ? httpJson : typedStdioJson,
        note: "Compatible with both local SQLite stdio and self-hosted Streamable HTTP.",
      },
      {
        id: "gemini-cli",
        label: "Gemini CLI",
        target: "~/.gemini/settings.json",
        badge: isHttp ? "Streamable HTTP" : "Local stdio",
        badgeCls: "ok",
        desc: "Configure Gemini CLI with httpUrl or local stdio JSON-RPC.",
        snippet: isHttp ? geminiHttpJson : typedStdioJson,
        note: "Pair with packages/agent-skill/SKILL.md for automatic schema-first drafting.",
      },
      {
        id: "chatgpt",
        label: "ChatGPT",
        target: "Remote MCP · OAuth2 DCR (RFC 7591)",
        badge: "OAuth2 PKCE",
        badgeCls: "accent",
        desc: "Connect remote OAuth2 MCP hosts using RFC 9728 / RFC 8414 discovery and PKCE.",
        snippet: chatgptOAuthSnippet,
        note: "Requires an HTTPS public origin (or Self-Hosted MCP Relay) reachable by the host.",
      },
      {
        id: "vscode",
        label: "VS Code",
        target: ".vscode/mcp.json",
        badge: isHttp ? "Streamable HTTP" : "Local stdio",
        badgeCls: "ok",
        desc: "Uses VS Code secure input prompts so your scoped API key stays out of workspace files.",
        snippet: isHttp ? vscodeHttpJson : vscodeStdioJson,
        note: "VS Code prompts once per session for ${input:omniApiKey}.",
      },
      {
        id: "windsurf",
        label: "Windsurf",
        target: "~/.codeium/windsurf/mcp_config.json",
        badge: isHttp ? "Streamable HTTP" : "Local stdio",
        badgeCls: "ok",
        desc: "Connect Windsurf Cascade directly to OmniSocial's 26 MCP tools.",
        snippet: isHttp ? windsurfHttpJson : typedStdioJson,
        note: "Export OMNI_API_KEY in your shell before starting Windsurf.",
      },
      {
        id: "streamable-http",
        label: "Custom Streamable HTTP",
        target: "POST /api/mcp · GET /api/mcp/sse",
        badge: "JSON-RPC 2.0",
        badgeCls: "warn",
        desc: "Direct HTTP integration for OpenClaw, LangGraph, CrewAI, custom agents, or curl.",
        snippet: customHttpCurl,
        note: "Optional Ed25519 request signing supported via X-Omni-Agent-Sig and X-Omni-Nonce.",
      },
    ];
  }

  function buildCliQuickstartSnippet() {
    const base = effectiveServerUrl();
    return [
      "# Authenticate via API key or OAuth2 Device/Token login (stores zero secrets in repo)",
      `export OMNI_API_URL=${shellQuote(base)}`,
      "npx omni auth:login",
      "",
      "# Inspect channels & JSON schemas before drafting",
      "omni channels:list",
      "omni channels:schema bluesky",
      "",
      "# Schedule a review-gated post on the next open slot",
      'omni posts:schedule --platform bluesky --text "Release notes are live." --next-slot --status review',
      "",
      "# Verify agent trust score & offline SHA-256 compliance bundle",
      "omni trust:status",
      "omni trust:verify-evidence ./evidence-bundle.json",
    ].join("\n");
  }

  // ---------- 2. Backend Data Loaders ----------

  let hubLoadError = "";

  function setHubBusy(busy) {
    const root = document.getElementById("agents-hub-root") || document.getElementById("camp-pane-mcp");
    if (!root) return;
    if (busy) root.setAttribute("aria-busy", "true");
    else root.removeAttribute("aria-busy");
  }

  function paintHubError(msg) {
    hubLoadError = String(msg || "").trim();
    const root = document.getElementById("agents-hub-root") || document.getElementById("camp-pane-mcp");
    if (!root) return;
    let alertBox = root.querySelector("#agents-hub-alert");
    if (!hubLoadError) {
      alertBox?.remove();
      return;
    }
    if (!alertBox) {
      alertBox = el("div", "mod-notice");
      alertBox.id = "agents-hub-alert";
      alertBox.setAttribute("role", "alert");
      root.prepend(alertBox);
    }
    alertBox.textContent = hubLoadError;
  }

  async function loadApiKeys() {
    if (!isSignedIn() || !hooks()?.beFetch) {
      apiKeys = [];
      apiKeysLoaded = false;
      paintHubError("");
      renderSettingsSummaryCard();
      return [];
    }
    setHubBusy(true);
    paintHubError("");
    try {
      const res = await hooks().beFetch("/api/api-keys" + wsQuery());
      const rows = Array.isArray(res?.api_keys)
        ? res.api_keys
        : Array.isArray(res?.keys)
          ? res.keys
          : Array.isArray(res?.items)
            ? res.items
            : [];
      apiKeys = rows;
      apiKeysLoaded = true;
    } catch {
      apiKeys = [];
      apiKeysLoaded = false;
      paintHubError("Couldn't load scoped API keys from the workspace server. Check your connection and refresh.");
    } finally {
      setHubBusy(false);
    }
    renderSettingsSummaryCard();
    if (activeSubTab === "keys") renderSubTabBody();
    return apiKeys;
  }

  async function loadOAuthAndRelays() {
    if (!isSignedIn() || !hooks()?.beFetch) {
      oauthApps = [];
      mcpRelays = [];
      oauthLoaded = false;
      renderSettingsSummaryCard();
      return;
    }
    const qs = wsQuery();
    const [appsRes, relaysRes] = await Promise.allSettled([
      hooks().beFetch("/api/oauth/apps" + qs),
      hooks().beFetch("/api/mcp/relays" + qs),
    ]);
    if (appsRes.status === "fulfilled") {
      const r = appsRes.value;
      oauthApps = Array.isArray(r?.apps) ? r.apps : Array.isArray(r?.oauth_apps) ? r.oauth_apps : [];
    } else {
      oauthApps = [];
    }
    if (relaysRes.status === "fulfilled") {
      const r = relaysRes.value;
      mcpRelays = Array.isArray(r?.relays) ? r.relays : Array.isArray(r?.mcp_relays) ? r.mcp_relays : [];
    } else {
      mcpRelays = [];
    }
    oauthLoaded = true;
    renderSettingsSummaryCard();
    if (activeSubTab === "oauth") renderSubTabBody();
  }

  function extractEndpointsFromOpenApi(spec) {
    if (!spec || typeof spec !== "object" || !spec.paths || typeof spec.paths !== "object") {
      return FALLBACK_V1_ENDPOINTS.slice();
    }
    const list = [];
    const methodsOrder = ["get", "post", "put", "patch", "delete"];
    for (const [pathKey, pathObj] of Object.entries(spec.paths)) {
      if (!pathObj || typeof pathObj !== "object") continue;
      for (const m of methodsOrder) {
        if (!pathObj[m]) continue;
        const op = pathObj[m];
        const fallbackMatch = FALLBACK_V1_ENDPOINTS.find(
          (f) => f.method === m.toUpperCase() && f.path === pathKey
        );
        const schemaExample = op?.requestBody?.content?.["application/json"]?.example
          || op?.requestBody?.content?.["application/json"]?.schema?.example
          || fallbackMatch?.sampleBody
          || null;
        list.push({
          method: m.toUpperCase(),
          path: pathKey,
          summary: cleanStr(op.summary || op.description || fallbackMatch?.summary || `${m.toUpperCase()} ${pathKey}`, 140),
          sampleBody: schemaExample,
        });
      }
    }
    return list.length ? list : FALLBACK_V1_ENDPOINTS.slice();
  }

  async function loadOpenApiAndCatalog() {
    // Only fetch live OpenAPI when a backend URL is explicitly configured (zero unprompted 404s in local/static mode).
    const configured = cleanStr(serverUrlOverride || hooks()?.getBackend?.()?.url || "", 500);
    if (!configured) return;
    const base = effectiveServerUrl();
    if (!base) return;
    if (cc()?.loadCatalog) void cc().loadCatalog();
    if (openApiLoadedFor === base && openApiSpec) return;
    try {
      const ctrl = typeof AbortController === "function" ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => ctrl.abort(), 7000) : null;
      let res;
      try {
        res = await fetch(base + "/api/v1/openapi.json", {
          method: "GET",
          headers: { Accept: "application/json" },
          ...(ctrl ? { signal: ctrl.signal } : {}),
        });
      } finally {
        if (timer) clearTimeout(timer);
      }
      if (res && res.ok) {
        const json = await res.json().catch(() => null);
        if (json && typeof json === "object") {
          openApiSpec = json;
          openApiLoadedFor = base;
          v1Endpoints = extractEndpointsFromOpenApi(json);
          if (selectedEndpointIdx >= v1Endpoints.length) selectedEndpointIdx = 0;
          if (activeSubTab === "tester") renderSubTabBody();
        }
      }
    } catch {
      // Offline / server unavailable: retain fallback OpenAPI endpoint list
    }
  }

  // ---------- 3. Sub-Tab Renderers ----------

  function buildOneTimeSecretCallout(title, secretValue, metaText, onDismiss) {
    const box = el("div", "ah-secret-callout");
    box.setAttribute("role", "status");
    const head = el("div", "ah-secret-head");
    head.append(
      el("strong", "", title),
      el("span", "mod-badge warn", "Shown once · Not stored in browser")
    );
    const meta = el("p", "hintline", metaText);
    const code = el("pre", "mcp-snippet-box ah-secret-code");
    code.tabIndex = 0;
    const inner = el("code", "", secretValue);
    code.appendChild(inner);

    const acts = el("div", "row mt2");
    const copyBtn = el("button", "btn small", "Copy secret");
    copyBtn.type = "button";
    copyBtn.addEventListener("click", () => copyText(secretValue, copyBtn, "Secret copied to clipboard."));
    const clearBtn = el("button", "ghost small", "I saved it — clear from screen");
    clearBtn.type = "button";
    clearBtn.addEventListener("click", onDismiss);
    acts.append(copyBtn, clearBtn);

    box.append(head, meta, code, acts);
    return box;
  }

  function renderClientsPane(container) {
    const frag = document.createDocumentFragment();

    // Config bar: Transport toggle + server URL + stdio params
    const configCard = el("div", "mod-card ah-card");
    const head = el("div", "mod-card-head");
    const headLeft = el("div");
    headLeft.append(
      el("h3", "", "1-Click MCP Clients, CLI, Agent Skill & Docker Hub"),
      el("p", "hintline", "Generate ready-to-paste configs for 10 MCP clients using placeholder env vars only. Every write is gated by Ed25519 trust checks & immutable SHA-256 evidence.")
    );
    const transportWrap = el("div", "chips ah-transport-switch");
    transportWrap.setAttribute("role", "group");
    transportWrap.setAttribute("aria-label", "MCP transport mode");
    for (const [val, lbl] of [["http", "Streamable HTTP (/api/mcp)"], ["stdio", "Local Stdio (SQLite)"]]) {
      const btn = el("button", "chipbtn", lbl);
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(transportMode === val));
      btn.addEventListener("click", () => {
        transportMode = val;
        renderSubTabBody();
      });
      transportWrap.appendChild(btn);
    }
    head.append(headLeft, transportWrap);
    configCard.appendChild(head);

    const formGrid = el("div", "mod-form-grid");
    const urlField = el("div", "field");
    const urlLbl = el("label", "flabel", "OmniSocial Server Base URL");
    urlLbl.htmlFor = "ah-server-url";
    const urlInp = el("input");
    urlInp.id = "ah-server-url";
    urlInp.type = "url";
    urlInp.autocomplete = "off";
    urlInp.spellcheck = false;
    urlInp.placeholder = "https://your-workspace.example or http://127.0.0.1:3000";
    urlInp.value = serverUrlOverride || effectiveServerUrl();
    urlInp.addEventListener("change", () => {
      serverUrlOverride = cleanStr(urlInp.value, 300);
      renderSubTabBody();
    });
    urlField.append(urlLbl, urlInp);
    formGrid.appendChild(urlField);

    if (transportMode === "stdio") {
      const pathField = el("div", "field");
      const pathLbl = el("label", "flabel", "Local MCP Script Path");
      pathLbl.htmlFor = "ah-stdio-path";
      const pathInp = el("input");
      pathInp.id = "ah-stdio-path";
      pathInp.autocomplete = "off";
      pathInp.spellcheck = false;
      pathInp.value = stdioScriptPath;
      pathInp.addEventListener("input", () => {
        stdioScriptPath = cleanStr(pathInp.value, 240);
        paintClientGrid();
      });
      pathField.append(pathLbl, pathInp);

      const uidField = el("div", "field");
      const uidLbl = el("label", "flabel", "OMNI_USER_ID (local numeric ID)");
      uidLbl.htmlFor = "ah-stdio-uid";
      const uidInp = el("input");
      uidInp.id = "ah-stdio-uid";
      uidInp.inputMode = "numeric";
      uidInp.autocomplete = "off";
      uidInp.placeholder = "e.g. 1";
      uidInp.value = stdioUserId;
      uidInp.addEventListener("input", () => {
        stdioUserId = cleanStr(uidInp.value, 20);
        paintClientGrid();
      });
      uidField.append(uidLbl, uidInp);
      formGrid.append(pathField, uidField);
    }
    configCard.appendChild(formGrid);

    const clients = buildClientConfigs();
    const filterBar = el("div", "mcp-filter-bar mt3");
    filterBar.setAttribute("role", "group");
    filterBar.setAttribute("aria-label", "Filter MCP client snippets");
    const addFilterBtn = (id, label) => {
      const btn = el("button", "ghost small", label);
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(clientFilter === id));
      btn.addEventListener("click", () => {
        clientFilter = id;
        filterBar.querySelectorAll("button").forEach((b) => {
          b.setAttribute("aria-pressed", String(b.dataset.ahClientFilter === clientFilter));
        });
        paintClientGrid();
      });
      btn.dataset.ahClientFilter = id;
      filterBar.appendChild(btn);
    };
    addFilterBtn("all", `All clients (${clients.length})`);
    for (const c of clients) addFilterBtn(c.id, c.label);
    configCard.appendChild(filterBar);

    frag.appendChild(configCard);

    const grid = el("div", "mcp-hub-grid ah-client-grid");
    const paintClientGrid = () => {
      const latest = buildClientConfigs();
      const visible = clientFilter === "all" ? latest : latest.filter((c) => c.id === clientFilter);
      const gFrag = document.createDocumentFragment();
      for (const c of visible) {
        const card = el("article", "mcp-card ah-client-card");
        card.dataset.ahClient = c.id;

        const cHead = el("div", "mcp-card-head");
        const cTitleWrap = el("div");
        cTitleWrap.append(
          el("h4", "ah-card-title", c.label),
          el("div", "meta-text", c.target)
        );
        cHead.append(cTitleWrap, el("span", "mod-badge " + c.badgeCls, c.badge));

        const desc = el("p", "desc", c.desc);
        const pre = el("pre", "mcp-snippet-box");
        pre.tabIndex = 0;
        pre.setAttribute("aria-label", `${c.label} MCP configuration snippet`);
        pre.appendChild(el("code", "", c.snippet));

        const foot = el("div", "mcp-card-foot");
        const btnRow = el("div", "row");
        const copyBtn = el("button", "ghost small", "Copy config");
        copyBtn.type = "button";
        copyBtn.addEventListener("click", () => copyText(c.snippet, copyBtn, `${c.label} config copied.`));
        btnRow.appendChild(copyBtn);
        foot.append(btnRow, el("p", "hintline", c.note));

        card.append(cHead, desc, pre, foot);
        gFrag.appendChild(card);
      }
      grid.replaceChildren(gFrag);
    };
    paintClientGrid();
    frag.appendChild(grid);

    // 3-Card Utility Strip: CLI Quickstart + Agent Skill Copy + Docker Self-Host
    const utilGrid = el("div", "mod-grid-3 ah-util-grid mt4");

    // Card 1: CLI Quickstart
    const cliCard = el("article", "mod-card ah-util-card");
    const cliHead = el("div", "mcp-card-head");
    cliHead.append(
      el("h4", "ah-card-title", "Zero-Dep omni CLI Quickstart"),
      el("span", "mod-badge accent", "PZ-092")
    );
    const cliSnippet = buildCliQuickstartSnippet();
    const cliPre = el("pre", "mcp-snippet-box");
    cliPre.tabIndex = 0;
    cliPre.appendChild(el("code", "", cliSnippet));
    const cliBtn = el("button", "ghost small", "Copy CLI commands");
    cliBtn.type = "button";
    cliBtn.addEventListener("click", () => copyText(cliSnippet, cliBtn, "CLI quickstart copied."));
    cliCard.append(
      cliHead,
      el("p", "desc", "Run npx omni or node backend/cli.js against your workspace API with JSON output and Ed25519 trust checks."),
      cliPre,
      cliBtn
    );

    // Card 2: Agent Skill Copy
    const skillCard = el("article", "mod-card ah-util-card");
    const skillHead = el("div", "mcp-card-head");
    skillHead.append(
      el("h4", "ah-card-title", "Portable Agent Skill (SKILL.md)"),
      el("span", "mod-badge ok", "PZ-093")
    );
    const skillPre = el("pre", "mcp-snippet-box ah-compact-pre");
    skillPre.tabIndex = 0;
    skillPre.appendChild(el("code", "", AGENT_SKILL_MARKDOWN));
    const skillBtn = el("button", "btn small", "Copy Agent Skill");
    skillBtn.type = "button";
    skillBtn.addEventListener("click", () => copyText(AGENT_SKILL_MARKDOWN, skillBtn, "Agent Skill (SKILL.md) copied."));
    skillCard.append(
      skillHead,
      el("p", "desc", "Paste into Claude Code, Cursor, Codex, Antigravity, or Gemini CLI skills to enforce OmniSocial's 4 safety guardrails."),
      skillPre,
      skillBtn
    );

    // Card 3: Docker Compose Self-Host
    const dockerCard = el("article", "mod-card ah-util-card");
    const dockerHead = el("div", "mcp-card-head");
    dockerHead.append(
      el("h4", "ah-card-title", "1-Command Docker Self-Host"),
      el("span", "mod-badge", "$0/mo · Alpine")
    );
    const dockerPre = el("pre", "mcp-snippet-box");
    dockerPre.tabIndex = 0;
    dockerPre.appendChild(el("code", "", DOCKER_COMPOSE_SNIPPET));
    const dockerBtn = el("button", "ghost small", "Copy Docker commands");
    dockerBtn.type = "button";
    dockerBtn.addEventListener("click", () => copyText(DOCKER_COMPOSE_SNIPPET, dockerBtn, "Docker commands copied."));
    dockerCard.append(
      dockerHead,
      el("p", "desc", "Run a lean 64–128 MB Node 22 Alpine container with persistent SQLite WAL volume, Streamable HTTP MCP, and Public API v1."),
      dockerPre,
      dockerBtn
    );

    utilGrid.append(cliCard, skillCard, dockerCard);
    frag.appendChild(utilGrid);

    // Sandboxed ui:// MCP Apps Widgets card
    const widgetCard = el("div", "mod-card ah-card mt4");
    const wHead = el("div", "mod-card-head");
    const wLeft = el("div");
    wLeft.append(
      el("h3", "", "Sandboxed ui:// MCP Apps Widgets"),
      el("p", "hintline", "Served via MCP resources/list and resources/read with strict zero-CDN CSP.")
    );
    wHead.append(wLeft, el("span", "mod-badge ok", "4 widgets · Zero CDN"));
    const wGrid = el("div", "ah-widget-grid");
    for (const w of MCP_WIDGETS) {
      const item = el("div", "ah-widget-item");
      const top = el("div", "ah-widget-top");
      top.append(el("strong", "", w.title), el("code", "ah-uri-code", w.uri));
      const cp = el("button", "ghost small", "Copy URI");
      cp.type = "button";
      cp.addEventListener("click", () => copyText(w.uri, cp, `Copied ${w.uri}`));
      item.append(top, el("p", "desc", w.desc), cp);
      wGrid.appendChild(item);
    }
    widgetCard.append(wHead, wGrid);
    frag.appendChild(widgetCard);

    container.replaceChildren(frag);
  }

  function renderApiKeysPane(container) {
    const frag = document.createDocumentFragment();

    if (!isSignedIn()) {
      const notice = el("div", "dc-notice");
      notice.appendChild(
        el("span", "", "Sign in to your workspace server in Settings to issue and revoke scoped omni_live_... workspace API keys.")
      );
      const goBtn = el("button", "btn small", "Open Settings sign-in");
      goBtn.type = "button";
      goBtn.addEventListener("click", () => hooks()?.openSettings?.(true));
      notice.appendChild(goBtn);
      frag.appendChild(notice);
      container.replaceChildren(frag);
      return;
    }

    if (pendingApiKeyReveal) {
      frag.appendChild(
        buildOneTimeSecretCallout(
          `New API key created: ${pendingApiKeyReveal.name}`,
          pendingApiKeyReveal.secret,
          `Prefix: ${pendingApiKeyReveal.prefix || "omni_live_..."} · Linked Agent ID: ${pendingApiKeyReveal.agentId || "server-managed"}. Copy this secret now — it cannot be retrieved again and is never saved in browser storage.`,
          () => {
            pendingApiKeyReveal = null;
            renderSubTabBody();
          }
        )
      );
    }

    // Create Scoped API Key card
    const createCard = el("div", "mod-card ah-card");
    const cHead = el("div", "mod-card-head");
    const cLeft = el("div");
    cLeft.append(
      el("h3", "", "Create Scoped Workspace API Key"),
      el("p", "hintline", "Issues an omni_live_... key bound to an Ed25519 agent identity with least-privilege scopes and optional channel allowlist.")
    );
    const refreshBtn = el("button", "ghost small", "Refresh keys");
    refreshBtn.type = "button";
    refreshBtn.addEventListener("click", () => void loadApiKeys());
    cHead.append(cLeft, refreshBtn);

    const form = el("form", "ah-form");
    form.noValidate = true;

    const topRow = el("div", "mod-form-grid");
    const nameF = el("div", "field");
    const nameLbl = el("label", "flabel", "Key label");
    nameLbl.htmlFor = "ah-key-name";
    const nameInp = el("input");
    nameInp.id = "ah-key-name";
    nameInp.required = true;
    nameInp.maxLength = 80;
    nameInp.autocomplete = "off";
    nameInp.placeholder = "e.g. Cursor Content Agent";
    nameF.append(nameLbl, nameInp);

    const rpmF = el("div", "field");
    const rpmLbl = el("label", "flabel", "Rate limit (req/min)");
    rpmLbl.htmlFor = "ah-key-rpm";
    const rpmInp = el("input");
    rpmInp.id = "ah-key-rpm";
    rpmInp.type = "number";
    rpmInp.min = "1";
    rpmInp.max = "600";
    rpmInp.value = "60";
    rpmF.append(rpmLbl, rpmInp);

    const ttlF = el("div", "field");
    const ttlLbl = el("label", "flabel", "Expiry (days, max 90)");
    ttlLbl.htmlFor = "ah-key-ttl";
    const ttlInp = el("input");
    ttlInp.id = "ah-key-ttl";
    ttlInp.type = "number";
    ttlInp.min = "1";
    ttlInp.max = "90";
    ttlInp.value = "90";
    ttlF.append(ttlLbl, ttlInp);

    topRow.append(nameF, rpmF, ttlF);

    // Scopes fieldset
    const scopesFs = el("fieldset", "cr-check-grid ah-scope-grid");
    scopesFs.appendChild(el("legend", "flabel", "Allowed Scopes (least privilege)"));
    const scopeInputs = [];
    for (const sc of API_SCOPES) {
      const lbl = el("label", "dc-check ah-check-compact");
      const cb = el("input");
      cb.type = "checkbox";
      cb.value = sc.id;
      cb.checked = sc.defaultOn;
      scopeInputs.push(cb);
      const txt = el("span", "", `${sc.id} — ${sc.label}`);
      lbl.append(cb, txt);
      scopesFs.appendChild(lbl);
    }

    // Channel allowlist fieldset
    const chanFs = el("fieldset", "cr-check-grid ah-channel-grid");
    chanFs.appendChild(el("legend", "flabel", "Channel Allowlist (leave unchecked for all workspace channels)"));
    const chanInputs = [];
    const directConns = cc()?.getDirectConnections?.() || [];
    const catalogChans = cc()?.getCatalog?.() || [];
    const channelChoices = [];
    const seenChan = new Set();
    for (const conn of directConns) {
      const slug = cc()?.resolveSlug?.(conn.platform) || String(conn.platform || "").toLowerCase();
      const key = conn.handle ? `${slug}:${conn.handle}` : slug;
      if (key && !seenChan.has(key)) {
        seenChan.add(key);
        channelChoices.push({ key, label: `${conn.platform} (${conn.handle || "connected"})` });
      }
    }
    for (const ch of catalogChans.filter((c) => c.tier === 1 || c.tier === 2).slice(0, 14)) {
      if (!seenChan.has(ch.id)) {
        seenChan.add(ch.id);
        channelChoices.push({ key: ch.id, label: ch.label });
      }
    }
    for (const choice of channelChoices) {
      const lbl = el("label", "dc-check ah-check-compact");
      const cb = el("input");
      cb.type = "checkbox";
      cb.value = choice.key;
      chanInputs.push(cb);
      lbl.append(cb, el("span", "", choice.label));
      chanFs.appendChild(lbl);
    }

    const customChanField = el("div", "field");
    const customChanLbl = el("label", "flabel", "Additional channel constraints (optional, comma-separated)");
    customChanLbl.htmlFor = "ah-key-custom-channels";
    const customChanInp = el("input");
    customChanInp.id = "ah-key-custom-channels";
    customChanInp.autocomplete = "off";
    customChanInp.placeholder = "e.g. bluesky:@team.bsky.social, wordpress:blog.example.com";
    customChanField.append(customChanLbl, customChanInp);

    const errEl = el("p", "field-error");
    errEl.setAttribute("role", "alert");

    const submitBtn = el("button", "btn small", "Generate scoped API key");
    submitBtn.type = "submit";

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      errEl.textContent = "";
      const name = cleanStr(nameInp.value, 80);
      if (!name) {
        errEl.textContent = "Enter a label for this API key.";
        nameInp.focus();
        return;
      }
      const scopes = scopeInputs.filter((c) => c.checked).map((c) => c.value);
      if (!scopes.length) {
        errEl.textContent = "Select at least one scope.";
        return;
      }
      const checkedChannels = chanInputs.filter((c) => c.checked).map((c) => c.value);
      const extraChannels = cleanStr(customChanInp.value, 400)
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const channelConstraints = [...new Set([...checkedChannels, ...extraChannels])];
      const rpm = Math.max(1, Math.min(600, Number(rpmInp.value) || 60));
      const ttlDays = Math.max(1, Math.min(90, Number(ttlInp.value) || 90));
      const ws = activeWorkspaceId();

      submitBtn.disabled = true;
      try {
        const res = await hooks().beFetch("/api/api-keys", {
          method: "POST",
          body: JSON.stringify({
            ...(ws ? { workspace_id: ws } : {}),
            name,
            scopes,
            channel_constraints: channelConstraints,
            rate_limit_rpm: rpm,
            ttl_days: ttlDays,
          }),
        });
        const rawSecret = typeof res?.secret === "string"
          ? res.secret
          : typeof res?.plain_key === "string"
            ? res.plain_key
            : typeof res?.api_key === "string"
              ? res.api_key
              : typeof res?.key === "string"
                ? res.key
                : typeof res?.token === "string"
                  ? res.token
                  : "";
        const rec = (res?.api_key && typeof res.api_key === "object")
          ? res.api_key
          : (res?.record || res?.key_record || res || {});
        if (rawSecret) {
          pendingApiKeyReveal = {
            secret: rawSecret,
            name: rec.name || name,
            prefix: rec.key_prefix || rawSecret.slice(0, 16),
            agentId: rec.agent_id || res?.agent_id || "",
          };
        }
        nameInp.value = "";
        customChanInp.value = "";
        notify(`Created scoped API key "${name}".`);
        await loadApiKeys();
        renderSubTabBody();
      } catch (err) {
        errEl.textContent = err?.message || "Could not create API key.";
      } finally {
        if (submitBtn.isConnected) submitBtn.disabled = false;
      }
    });

    form.append(topRow, scopesFs, chanFs, customChanField, errEl, submitBtn);
    createCard.append(cHead, form);
    frag.appendChild(createCard);

    // Existing API Keys list
    const listCard = el("div", "mod-card ah-card mt4");
    const lHead = el("div", "mod-card-head");
    lHead.append(
      el("h3", "", `Workspace API Keys (${apiKeys.length})`),
      el("span", "meta-text", "Only key prefixes & SHA-256 hashes are stored server-side")
    );
    const listWrap = el("div", "list");
    if (!apiKeys.length) {
      const empty = el("div", "empty");
      empty.append(
        el("strong", "", "No API keys yet"),
        el("span", "", "Create a scoped omni_live_... key above to connect external MCP clients, CLI, or n8n workflows.")
      );
      listWrap.appendChild(empty);
    } else {
      for (const k of apiKeys) {
        const isRevoked = Boolean(k.revoked_at);
        const row = el("div", "item ah-key-row" + (isRevoked ? " is-revoked" : ""));
        const main = el("div", "main");
        const titleLine = el("div", "meta");
        titleLine.append(
          el("strong", "", k.name || "API key"),
          el("code", "ah-mono-chip", `${k.key_prefix || "omni_live_"}…`),
          el("span", "mod-badge " + (isRevoked ? "danger" : "ok"), isRevoked ? "Revoked" : "Active")
        );
        if (k.agent_id) titleLine.appendChild(el("span", "mod-badge", `Agent: ${k.agent_id}`));

        const scopesArr = Array.isArray(k.scopes)
          ? k.scopes
          : typeof k.scopes_json === "string"
            ? safeParseArray(k.scopes_json)
            : [];
        const chansArr = Array.isArray(k.channel_constraints)
          ? k.channel_constraints
          : typeof k.channel_constraints_json === "string"
            ? safeParseArray(k.channel_constraints_json)
            : [];

        const pillRow = el("div", "ah-pill-row");
        for (const sc of scopesArr) pillRow.appendChild(el("span", "au-meta-pill", sc));
        if (chansArr.length) {
          for (const ch of chansArr) pillRow.appendChild(el("span", "mod-badge accent", `Channel: ${ch}`));
        } else {
          pillRow.appendChild(el("span", "meta-text", "All workspace channels"));
        }

        const metaLine = el(
          "div",
          "desc",
          `Rate: ${k.rate_limit_rpm || 60} rpm · Last used: ${formatDateTime(k.last_used_at)} · Expires: ${formatDateTime(k.expires_at)}`
        );
        main.append(titleLine, pillRow, metaLine);

        const acts = el("div", "acts");
        if (!isRevoked) {
          const revokeBtn = el("button", "ghost small danger-text", "Revoke");
          revokeBtn.type = "button";
          revokeBtn.addEventListener("click", async () => {
            const ok = hooks()?.askConfirm
              ? await hooks().askConfirm(`Revoke API key "${k.name}" (${k.key_prefix}...)? Any agent or CLI using it will be denied immediately.`, { safeDefault: true, okLabel: "Revoke key" })
              : true;
            if (!ok) return;
            revokeBtn.disabled = true;
            try {
              await hooks().beFetch("/api/api-keys/" + encodeURIComponent(String(k.id)) + wsQuery(), { method: "DELETE" });
              notify(`Revoked API key "${k.name}".`);
              await loadApiKeys();
            } catch (err) {
              notify("Could not revoke key: " + (err?.message || "Server error."));
            } finally {
              if (revokeBtn.isConnected) revokeBtn.disabled = false;
            }
          });
          acts.appendChild(revokeBtn);
        }
        row.append(main, acts);
        listWrap.appendChild(row);
      }
    }
    listCard.append(lHead, listWrap);
    frag.appendChild(listCard);

    container.replaceChildren(frag);
  }

  function safeParseArray(jsonStr) {
    try {
      const parsed = JSON.parse(jsonStr);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function renderOAuthAndRelaysPane(container) {
    const frag = document.createDocumentFragment();
    const base = effectiveServerUrl();

    // OAuth2 Discovery Reference Card
    const discCard = el("div", "mod-card ah-card");
    const dHead = el("div", "mod-card-head");
    const dLeft = el("div");
    dLeft.append(
      el("h3", "", "OAuth2 PKCE & RFC 7591 Dynamic Client Registration"),
      el("p", "hintline", "Standard discovery endpoints for ChatGPT, Claude Directory, Cursor, and remote MCP clients.")
    );
    const refreshBtn = el("button", "ghost small", "Refresh apps & relays");
    refreshBtn.type = "button";
    refreshBtn.addEventListener("click", () => void loadOAuthAndRelays());
    dHead.append(dLeft, refreshBtn);

    const endpoints = [
      ["Authorization Server Metadata (RFC 8414)", `${base}/.well-known/oauth-authorization-server`],
      ["Protected Resource Metadata (RFC 9728)", `${base}/.well-known/oauth-protected-resource`],
      ["Dynamic Client Registration (RFC 7591)", `${base}/api/oauth/register`],
      ["Streamable HTTP MCP Endpoint", `${base}/api/mcp`],
    ];
    const epList = el("div", "ah-endpoint-list");
    for (const [lbl, url] of endpoints) {
      const row = el("div", "ah-endpoint-row");
      const info = el("div", "ah-endpoint-info");
      info.append(el("span", "meta-text", lbl), el("code", "ah-uri-code", url));
      const cp = el("button", "ghost small", "Copy");
      cp.type = "button";
      cp.addEventListener("click", () => copyText(url, cp, `${lbl} copied.`));
      row.append(info, cp);
      epList.appendChild(row);
    }
    discCard.append(dHead, epList);
    frag.appendChild(discCard);

    if (!isSignedIn()) {
      const notice = el("div", "dc-notice mt4");
      notice.appendChild(el("span", "", "Sign in to manage approved OAuth2 applications and self-hosted MCP relays."));
      const goBtn = el("button", "btn small", "Open Settings sign-in");
      goBtn.type = "button";
      goBtn.addEventListener("click", () => hooks()?.openSettings?.(true));
      notice.appendChild(goBtn);
      frag.appendChild(notice);
      container.replaceChildren(frag);
      return;
    }

    // Approved OAuth2 Apps Card
    const appsCard = el("div", "mod-card ah-card mt4");
    const aHead = el("div", "mod-card-head");
    aHead.append(
      el("h3", "", `OAuth2 Approved Apps (${oauthApps.length})`),
      el("span", "meta-text", "Revoking an app immediately invalidates all issued access & refresh tokens")
    );
    const appsList = el("div", "list");
    if (!oauthApps.length) {
      const empty = el("div", "empty");
      empty.append(
        el("strong", "", "No OAuth2 apps approved yet"),
        el("span", "", "Clients that connect through RFC 7591 DCR or OAuth2 PKCE appear here for instant review and revocation.")
      );
      appsList.appendChild(empty);
    } else {
      for (const app of oauthApps) {
        const row = el("div", "item");
        const main = el("div", "main");
        const titleLine = el("div", "meta");
        titleLine.append(
          el("strong", "", app.name || app.client_id || "OAuth App"),
          el("code", "ah-mono-chip", String(app.client_id || app.id || "")),
          el("span", "mod-badge " + (app.is_dcr ? "accent" : ""), app.is_dcr ? "RFC 7591 DCR" : "Registered")
        );
        const scopes = Array.isArray(app.scopes) ? app.scopes : safeParseArray(app.scopes_json);
        const redirects = Array.isArray(app.redirect_uris) ? app.redirect_uris : safeParseArray(app.redirect_uris_json);
        const activeToks = Number.isFinite(Number(app.active_tokens)) ? ` · Active tokens: ${Number(app.active_tokens)}` : "";
        const detail = el(
          "div",
          "desc",
          `Scopes: ${scopes.length ? scopes.join(", ") : "default"}${activeToks} · Redirects: ${redirects.length ? redirects.join(", ") : "—"} · Added: ${formatDateTime(app.created_at)}`
        );
        main.append(titleLine, detail);

        const acts = el("div", "acts");
        const revBtn = el("button", "ghost small danger-text", "Revoke app");
        revBtn.type = "button";
        revBtn.addEventListener("click", async () => {
          const ok = hooks()?.askConfirm
            ? await hooks().askConfirm(`Revoke OAuth2 app "${app.name || app.client_id}"? All active tokens for this app will stop working.`, { safeDefault: true, okLabel: "Revoke app" })
            : true;
          if (!ok) return;
          revBtn.disabled = true;
          try {
            await hooks().beFetch("/api/oauth/apps/" + encodeURIComponent(String(app.id || app.client_id)) + wsQuery(), { method: "DELETE" });
            notify(`Revoked OAuth2 app "${app.name || app.client_id}".`);
            await loadOAuthAndRelays();
          } catch (err) {
            notify("Could not revoke app: " + (err?.message || "Server error."));
          } finally {
            if (revBtn.isConnected) revBtn.disabled = false;
          }
        });
        acts.appendChild(revBtn);
        row.append(main, acts);
        appsList.appendChild(row);
      }
    }
    appsCard.append(aHead, appsList);
    frag.appendChild(appsCard);

    // Self-Hosted MCP Relays Card
    const relayCard = el("div", "mod-card ah-card mt4");
    const rHead = el("div", "mod-card-head");
    const rLeft = el("div");
    rLeft.append(
      el("h3", "", `Self-Hosted MCP Relays (${mcpRelays.length})`),
      el("p", "hintline", "Bridge a cloud OAuth2 MCP client securely to a self-hosted OmniSocial instance using an opt-in relay token.")
    );
    rHead.append(rLeft, el("span", "mod-badge", "PZ-096"));
    relayCard.appendChild(rHead);

    if (pendingRelayReveal) {
      relayCard.appendChild(
        buildOneTimeSecretCallout(
          `Relay token issued: ${pendingRelayReveal.label}`,
          pendingRelayReveal.token,
          `Target: ${pendingRelayReveal.targetUrl}. Set OMNI_MCP_RELAY_TOKEN on your self-hosted instance. Never saved in browser storage.`,
          () => {
            pendingRelayReveal = null;
            renderSubTabBody();
          }
        )
      );
    }

    const rForm = el("form", "ah-form mb4");
    rForm.noValidate = true;
    const rGrid = el("div", "mod-form-grid");
    const rLblF = el("div", "field");
    const rLblL = el("label", "flabel", "Relay label");
    rLblL.htmlFor = "ah-relay-label";
    const rLblInp = el("input");
    rLblInp.id = "ah-relay-label";
    rLblInp.required = true;
    rLblInp.maxLength = 80;
    rLblInp.placeholder = "e.g. Home Lab Docker Server";
    rLblF.append(rLblL, rLblInp);

    const rUrlF = el("div", "field");
    const rUrlL = el("label", "flabel", "Self-hosted Target URL (HTTPS)");
    rUrlL.htmlFor = "ah-relay-url";
    const rUrlInp = el("input");
    rUrlInp.id = "ah-relay-url";
    rUrlInp.type = "url";
    rUrlInp.required = true;
    rUrlInp.placeholder = "https://omni.yourdomain.example";
    rUrlF.append(rUrlL, rUrlInp);
    rGrid.append(rLblF, rUrlF);

    const rErr = el("p", "field-error");
    rErr.setAttribute("role", "alert");
    const rAddBtn = el("button", "btn small", "Register MCP relay");
    rAddBtn.type = "submit";

    rForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      rErr.textContent = "";
      const label = cleanStr(rLblInp.value, 80);
      const targetUrl = safeServerUrl(rUrlInp.value);
      if (!label) {
        rErr.textContent = "Enter a relay label.";
        rLblInp.focus();
        return;
      }
      if (!targetUrl) {
        rErr.textContent = "Enter a valid https:// target URL (or http://127.0.0.1 for local testing).";
        rUrlInp.focus();
        return;
      }
      rAddBtn.disabled = true;
      try {
        const ws = activeWorkspaceId();
        const res = await hooks().beFetch("/api/mcp/relays", {
          method: "POST",
          body: JSON.stringify({
            ...(ws ? { workspace_id: ws } : {}),
            label,
            target_url: targetUrl,
          }),
        });
        const tok = res?.relay_token || res?.token || "";
        if (tok) {
          pendingRelayReveal = { token: String(tok), label, targetUrl };
        }
        rLblInp.value = "";
        rUrlInp.value = "";
        notify(`Registered MCP relay "${label}".`);
        await loadOAuthAndRelays();
        renderSubTabBody();
      } catch (err) {
        rErr.textContent = err?.message || "Could not register MCP relay.";
      } finally {
        if (rAddBtn.isConnected) rAddBtn.disabled = false;
      }
    });
    rForm.append(rGrid, rErr, rAddBtn);
    relayCard.appendChild(rForm);

    const relayList = el("div", "list");
    if (!mcpRelays.length) {
      const empty = el("div", "empty");
      empty.append(
        el("strong", "", "No MCP relays registered"),
        el("span", "", "Register a relay above if you want a cloud MCP host to reach a self-hosted OmniSocial server.")
      );
      relayList.appendChild(empty);
    } else {
      for (const rel of mcpRelays) {
        const row = el("div", "item");
        const main = el("div", "main");
        const top = el("div", "meta");
        top.append(
          el("strong", "", rel.label || "MCP Relay"),
          el("span", "mod-badge " + (rel.enabled === 0 || rel.enabled === false ? "warn" : "ok"), rel.enabled === 0 || rel.enabled === false ? "Disabled" : "Enabled")
        );
        main.append(
          top,
          el("div", "desc", `${rel.target_url || "—"} · Last seen: ${formatDateTime(rel.last_seen_at)}`)
        );
        const acts = el("div", "acts");
        const delBtn = el("button", "ghost small danger-text", "Delete");
        delBtn.type = "button";
        delBtn.addEventListener("click", async () => {
          delBtn.disabled = true;
          try {
            await hooks().beFetch("/api/mcp/relays/" + encodeURIComponent(String(rel.id)) + wsQuery(), { method: "DELETE" });
            notify(`Removed MCP relay "${rel.label || rel.id}".`);
            await loadOAuthAndRelays();
          } catch (err) {
            notify("Could not delete relay: " + (err?.message || "Server error."));
          } finally {
            if (delBtn.isConnected) delBtn.disabled = false;
          }
        });
        acts.appendChild(delBtn);
        row.append(main, acts);
        relayList.appendChild(row);
      }
    }
    relayCard.appendChild(relayList);
    frag.appendChild(relayCard);

    container.replaceChildren(frag);
  }

  function buildSamplePayloadForChannel(slug) {
    const ch = cc()?.findChannel?.(slug);
    if (!ch) return null;
    const fields = cc()?.normalizeSchemaFields?.(ch.platformMetaSchema) || [];
    const meta = {};
    for (const f of fields.slice(0, 4)) {
      if (f.type === "boolean") meta[f.key] = false;
      else if (f.type === "number") meta[f.key] = f.min || 1;
      else if (f.type === "int_list") meta[f.key] = [1];
      else if (f.type === "string_list") meta[f.key] = [f.key === "langs" ? "en" : "omnisocial"];
      else if (f.type === "select" && Array.isArray(f.options) && f.options.length) meta[f.key] = f.options[0];
      else meta[f.key] = f.placeholder || `Your ${f.key}`;
    }
    return {
      platform: ch.label,
      account: ch.handlePlaceholder || "@yourbrand",
      text: `Draft for ${ch.label}`,
      status: "draft",
      timezone: "UTC",
      platform_meta: meta,
    };
  }

  function renderApiTesterPane(container) {
    const frag = document.createDocumentFragment();
    const base = effectiveServerUrl();
    const ep = v1Endpoints[selectedEndpointIdx] || v1Endpoints[0];

    const card = el("div", "mod-card ah-card");
    const head = el("div", "mod-card-head");
    const left = el("div");
    left.append(
      el("h3", "", "Interactive Public API v1 Payload Tester"),
      el("p", "hintline", `Reads live /api/v1/openapi.json (${v1Endpoints.length} operations) & /api/channels/catalog. Test payloads directly against your server without leaving OmniSocial.`)
    );
    const reloadSpecBtn = el("button", "ghost small", openApiSpec ? "OpenAPI loaded · Reload" : "Load live OpenAPI");
    reloadSpecBtn.type = "button";
    reloadSpecBtn.addEventListener("click", () => {
      openApiLoadedFor = "";
      void loadOpenApiAndCatalog();
    });
    head.append(left, reloadSpecBtn);
    card.appendChild(head);

    const grid = el("div", "mod-form-grid");

    // Endpoint selector
    const epField = el("div", "field");
    const epLbl = el("label", "flabel", "Endpoint (/api/v1/*)");
    epLbl.htmlFor = "ah-v1-endpoint";
    const epSel = el("select");
    epSel.id = "ah-v1-endpoint";
    v1Endpoints.forEach((item, idx) => {
      epSel.appendChild(new Option(`${item.method} ${item.path} — ${item.summary}`, String(idx)));
    });
    epSel.value = String(selectedEndpointIdx);
    epSel.addEventListener("change", () => {
      selectedEndpointIdx = Math.max(0, Math.min(v1Endpoints.length - 1, Number(epSel.value) || 0));
      const next = v1Endpoints[selectedEndpointIdx];
      testerBodyText = next?.sampleBody ? JSON.stringify(next.sampleBody, null, 2) : "";
      testerResponse = null;
      renderSubTabBody();
    });
    epField.append(epLbl, epSel);

    // Channel Schema Quick-Fill selector
    const chField = el("div", "field");
    const chLbl = el("label", "flabel", "Fill platform_meta from Channel Catalog");
    chLbl.htmlFor = "ah-v1-channel";
    const chSel = el("select");
    chSel.id = "ah-v1-channel";
    chSel.appendChild(new Option("Choose channel schema template...", ""));
    const catalog = cc()?.getCatalog?.() || [];
    for (const ch of catalog) {
      chSel.appendChild(new Option(`${ch.label} (Tier ${ch.tier} · max ${ch.maxChars} chars)`, ch.id));
    }
    chSel.value = testerChannelSlug;
    chSel.addEventListener("change", () => {
      testerChannelSlug = chSel.value;
      if (testerChannelSlug) {
        const postIdx = v1Endpoints.findIndex((x) => x.method === "POST" && x.path === "/api/v1/posts");
        if (postIdx >= 0) selectedEndpointIdx = postIdx;
        const sample = buildSamplePayloadForChannel(testerChannelSlug);
        if (sample) testerBodyText = JSON.stringify(sample, null, 2);
        renderSubTabBody();
      }
    });
    chField.append(chLbl, chSel);

    // Optional in-memory API key override
    const authField = el("div", "field");
    const authLbl = el("label", "flabel", "Bearer API Key (optional, memory-only)");
    authLbl.htmlFor = "ah-v1-key";
    const authInp = el("input");
    authInp.id = "ah-v1-key";
    authInp.type = "password";
    authInp.autocomplete = "off";
    authInp.placeholder = isSignedIn() ? "Blank uses your signed-in session token" : "Paste omni_live_... key for live call";
    authInp.value = testerCustomKey;
    authInp.addEventListener("input", () => {
      testerCustomKey = authInp.value.trim();
    });
    authField.append(authLbl, authInp);

    grid.append(epField, chField, authField);
    card.appendChild(grid);

    const hasBody = ep && ["POST", "PUT", "PATCH"].includes(ep.method);
    if (hasBody) {
      if (!testerBodyText && ep.sampleBody) {
        testerBodyText = JSON.stringify(ep.sampleBody, null, 2);
      }
      const bodyField = el("div", "field mt3");
      const bodyLbl = el("label", "flabel", "JSON Request Body");
      bodyLbl.htmlFor = "ah-v1-body";
      const bodyTa = el("textarea", "ah-json-input");
      bodyTa.id = "ah-v1-body";
      bodyTa.rows = 8;
      bodyTa.spellcheck = false;
      bodyTa.value = testerBodyText;
      bodyTa.addEventListener("input", () => {
        testerBodyText = bodyTa.value;
      });
      bodyField.append(bodyLbl, bodyTa);
      card.appendChild(bodyField);
    }

    const errEl = el("p", "field-error");
    errEl.setAttribute("role", "alert");
    card.appendChild(errEl);

    const acts = el("div", "row mt3");
    const sendBtn = el("button", "btn small", testerBusy ? "Sending..." : `Send ${ep.method} request`);
    sendBtn.type = "button";
    sendBtn.disabled = testerBusy;
    sendBtn.addEventListener("click", async () => {
      errEl.textContent = "";
      let parsedBody = undefined;
      if (hasBody && testerBodyText.trim()) {
        try {
          parsedBody = JSON.parse(testerBodyText);
        } catch (parseErr) {
          errEl.textContent = "Invalid JSON body: " + (parseErr?.message || "check syntax.");
          return;
        }
      }
      // The sign-in goes only to the server it belongs to. Another address gets a request without it, or with a key typed here.
      const signedIn = hooks()?.getBackend?.() || {}, home = safeServerUrl(signedIn.url || "");
      const token = testerCustomKey || (home && home === base ? signedIn.token : "") || "";
      const ws = activeWorkspaceId();
      let resolvedPath = ep.path;
      if (resolvedPath.includes(":id")) {
        const id = typeof askPrompt === "function" ? await askPrompt("Which id should this request use?", "") : "";
        if (!id || !id.trim()) return;
        resolvedPath = resolvedPath.replace(":id", encodeURIComponent(id.trim()));
      }
      const targetUrl = base + resolvedPath + (ws && ep.method === "GET" && !resolvedPath.includes("?") ? `?workspace_id=${encodeURIComponent(String(ws))}` : "");

      testerBusy = true;
      renderSubTabBody();
      const t0 = performance.now();
      try {
        const headers = { Accept: "application/json" };
        if (hasBody) headers["Content-Type"] = "application/json";
        if (token) headers.Authorization = `Bearer ${token}`;
        const res = await fetch(targetUrl, {
          method: ep.method,
          headers,
          body: hasBody && parsedBody !== undefined ? JSON.stringify(parsedBody) : undefined,
          signal: AbortSignal.timeout(30000),
        });
        const ms = Math.round(performance.now() - t0);
        const text = await res.text();
        let pretty = text;
        try {
          pretty = JSON.stringify(JSON.parse(text), null, 2);
        } catch {
          // Keep raw text when response is not JSON
        }
        const reqId = res.headers.get("x-request-id") || "";
        const rl = res.headers.get("x-ratelimit-remaining") || "";
        const hParts = [];
        if (reqId) hParts.push(`X-Request-Id: ${reqId}`);
        if (rl) hParts.push(`RateLimit-Remaining: ${rl}`);
        testerResponse = {
          status: res.status,
          ok: res.ok,
          ms,
          headersSummary: hParts.join(" · "),
          bodyText: pretty.slice(0, 24000),
        };
      } catch (err) {
        testerResponse = {
          status: 0,
          ok: false,
          ms: Math.round(performance.now() - t0),
          headersSummary: "",
          bodyText: err?.name === "TimeoutError" ? "The server did not answer within 30 seconds." : err?.message || "Network error — verify your OmniSocial backend is running.",
        };
      } finally {
        testerBusy = false;
        renderSubTabBody();
      }
    });

    const curlBtn = el("button", "ghost small", "Copy cURL");
    curlBtn.type = "button";
    curlBtn.addEventListener("click", () => {
      const targetUrl = base + ep.path;
      const lines = [
        `curl -X ${ep.method} ${shellQuote(targetUrl)} \\`,
        '  -H "Authorization: Bearer ${OMNI_API_KEY}" \\',
        '  -H "Accept: application/json"',
      ];
      if (hasBody && testerBodyText.trim()) {
        lines[lines.length - 1] += " \\";
        lines.push('  -H "Content-Type: application/json" \\');
        lines.push(`  -d '${testerBodyText.trim().replace(/'/g, "'\\''")}'`);
      }
      copyText(lines.join("\n"), curlBtn, "cURL command copied (uses ${OMNI_API_KEY} placeholder).");
    });

    acts.append(sendBtn, curlBtn);
    card.appendChild(acts);

    if (testerResponse) {
      const resBox = el("div", "ah-tester-response mt4");
      const rMeta = el("div", "meta mb2");
      rMeta.append(
        el("span", "mod-badge " + (testerResponse.ok ? "ok" : "danger"), testerResponse.status ? `HTTP ${testerResponse.status}` : "Network error"),
        el("span", "au-meta-pill", `${testerResponse.ms} ms`)
      );
      if (testerResponse.headersSummary) {
        rMeta.appendChild(el("span", "meta-text", testerResponse.headersSummary));
      }
      const pre = el("pre", "mcp-snippet-box ah-response-pre");
      pre.tabIndex = 0;
      pre.appendChild(el("code", "", testerResponse.bodyText));
      resBox.append(rMeta, pre);
      card.appendChild(resBox);
    }

    frag.appendChild(card);
    container.replaceChildren(frag);
  }

  // ---------- 4. Main Mount in #s-campaigns (#camp-pane-mcp) & #s-settings ----------

  function renderSubTabBody() {
    const body = document.getElementById("ah-subtab-body");
    if (!body) return;
    document.querySelectorAll("[data-ah-subtab]").forEach((btn) => {
      const on = btn.dataset.ahSubtab === activeSubTab;
      btn.setAttribute("aria-selected", String(on));
      btn.tabIndex = on ? 0 : -1;
    });
    if (activeSubTab === "clients") {
      renderClientsPane(body);
    } else if (activeSubTab === "keys") {
      renderApiKeysPane(body);
    } else if (activeSubTab === "oauth") {
      renderOAuthAndRelaysPane(body);
    } else {
      renderApiTesterPane(body);
    }
  }

  function selectSubTab(next) {
    const valid = ["clients", "keys", "oauth", "tester"];
    activeSubTab = valid.includes(next) ? next : "clients";
    renderSubTabBody();
    if (activeSubTab === "keys" && !apiKeysLoaded && isSignedIn()) void loadApiKeys();
    if (activeSubTab === "oauth" && !oauthLoaded && isSignedIn()) void loadOAuthAndRelays();
    if (activeSubTab === "tester") void loadOpenApiAndCatalog();
  }

  function ensureCampaignsHubMounted() {
    const pane = document.getElementById("camp-pane-mcp");
    if (!pane) return;
    if (document.getElementById("ah-campaign-hub")) return;

    const root = el("section", "ah-hub-root mt4");
    root.id = "ah-campaign-hub";
    root.setAttribute("aria-label", "Phase 2 AI Agents, MCP, API Keys and OAuth2 Hub");

    const headCard = el("div", "mod-card ah-banner-card mb4");
    const hRow = el("div", "mod-card-head");
    const hLeft = el("div");
    hLeft.append(
      el("h2", "", "Phase 2 Agentic Ecosystem: Streamable HTTP MCP, Scoped API Keys, OAuth2 & Public API v1"),
      el("p", "hintline", "Connect 10 AI agent clients, manage scoped omni_live_... workspace API keys, review OAuth2 DCR apps & MCP relays, and test /api/v1/* payloads live.")
    );
    const badgeRow = el("div", "dc-badges");
    badgeRow.append(
      el("span", "mod-badge ok", "26 MCP Tools"),
      el("span", "mod-badge accent", "Ed25519 Trust-Gated"),
      el("span", "mod-badge", "Zero-CDN CSP")
    );
    hRow.append(hLeft, badgeRow);

    const tabs = el("div", "mod-tabs ah-subtabs");
    tabs.setAttribute("role", "tablist");
    tabs.setAttribute("aria-label", "AI Agents Hub panels");
    const tabDefs = [
      ["clients", "MCP Clients, CLI & Skill"],
      ["keys", "Scoped API Keys"],
      ["oauth", "OAuth2 Apps & MCP Relays"],
      ["tester", "Public API v1 Tester"],
    ];
    for (const [id, label] of tabDefs) {
      const b = el("button", "", label);
      b.type = "button";
      b.setAttribute("role", "tab");
      b.dataset.ahSubtab = id;
      b.setAttribute("aria-selected", String(activeSubTab === id));
      b.tabIndex = activeSubTab === id ? 0 : -1;
      b.addEventListener("click", () => selectSubTab(id));
      tabs.appendChild(b);
    }

    headCard.append(hRow, tabs);

    const body = el("div", "ah-subtab-body");
    body.id = "ah-subtab-body";
    body.setAttribute("role", "tabpanel");

    root.append(headCard, body);
    pane.appendChild(root);
    renderSubTabBody();
  }

  function renderSettingsSummaryCard() {
    const layout = document.querySelector("#s-settings .settings-layout");
    if (!layout) return;
    let card = document.getElementById("ah-settings-dev-card");
    if (!card) {
      card = el("section", "workspace-surface ah-settings-card");
      card.id = "ah-settings-dev-card";
      card.setAttribute("aria-labelledby", "ah-settings-dev-title");
      layout.appendChild(card);
    }

    const frag = document.createDocumentFragment();
    const title = el("h2", "sectitle", "AI Agents, API Keys & OAuth2");
    title.id = "ah-settings-dev-title";
    const sub = el(
      "p",
      "sub mb3",
      "Issue scoped omni_live_... workspace API keys, configure 10 MCP clients over Streamable HTTP or stdio, and revoke OAuth2 DCR apps or MCP relays."
    );

    const kpiRow = el("div", "ah-settings-kpis mb3");
    const activeKeysCount = apiKeys.filter((k) => !k.revoked_at).length;
    const stats = [
      ["Active API keys", isSignedIn() ? String(activeKeysCount) : "—"],
      ["OAuth2 apps", isSignedIn() ? String(oauthApps.length) : "—"],
      ["MCP relays", isSignedIn() ? String(mcpRelays.length) : "—"],
      ["MCP endpoint", `${effectiveServerUrl()}/api/mcp`],
    ];
    for (const [lbl, val] of stats) {
      const box = el("div", "ah-mini-stat");
      box.append(el("span", "meta-text", lbl), el("strong", "ah-mini-val", val));
      kpiRow.appendChild(box);
    }

    const acts = el("div", "row");
    const openKeysBtn = el("button", "btn small", "Manage API keys");
    openKeysBtn.type = "button";
    openKeysBtn.addEventListener("click", () => openHub("keys"));

    const openMcpBtn = el("button", "ghost small", "MCP clients & CLI");
    openMcpBtn.type = "button";
    openMcpBtn.addEventListener("click", () => openHub("clients"));

    const openOAuthBtn = el("button", "ghost small", "OAuth apps & relays");
    openOAuthBtn.type = "button";
    openOAuthBtn.addEventListener("click", () => openHub("oauth"));

    const openTesterBtn = el("button", "ghost small", "API v1 tester");
    openTesterBtn.type = "button";
    openTesterBtn.addEventListener("click", () => openHub("tester"));

    acts.append(openKeysBtn, openMcpBtn, openOAuthBtn, openTesterBtn);
    frag.append(title, sub, kpiRow, acts);
    card.replaceChildren(frag);
  }

  function openHub(subTab = "clients") {
    hooks()?.openSection?.("campaigns");
    window.OmniCampaigns?.selectTab?.("mcp");
    ensureCampaignsHubMounted();
    selectSubTab(subTab);
    requestAnimationFrame(() => {
      document.getElementById("ah-campaign-hub")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  function watchCampaignsMount() {
    const campSec = document.getElementById("s-campaigns");
    if (!campSec) return;

    const attachPaneObserver = () => {
      const pane = document.getElementById("camp-pane-mcp");
      if (!pane) return;
      ensureCampaignsHubMounted();
      if (!mcpPaneObserver && typeof MutationObserver === "function") {
        mcpPaneObserver = new MutationObserver(() => {
          if (!document.getElementById("ah-campaign-hub")) {
            ensureCampaignsHubMounted();
          }
        });
        mcpPaneObserver.observe(pane, { childList: true });
      }
    };

    attachPaneObserver();
    if (!campaignsObserver && typeof MutationObserver === "function") {
      campaignsObserver = new MutationObserver(() => attachPaneObserver());
      campaignsObserver.observe(campSec, { childList: true, subtree: false });
    }
  }

  function boot() {
    if (booted) return;
    if (!document.getElementById("s-campaigns") && !document.getElementById("s-settings")) return;
    booted = true;
    watchCampaignsMount();
    renderSettingsSummaryCard();

    if (isSignedIn()) {
      void loadApiKeys();
      void loadOAuthAndRelays();
    }
    void loadOpenApiAndCatalog();

    // Refresh when Settings or Campaigns become active; clear one-time secrets on page hide
    const settingsSec = document.getElementById("s-settings");
    if (settingsSec && typeof MutationObserver === "function") {
      new MutationObserver(() => {
        if (settingsSec.classList.contains("active")) {
          if (isSignedIn()) {
            void loadApiKeys();
            void loadOAuthAndRelays();
          } else {
            clearEphemeralSecrets();
            renderSettingsSummaryCard();
          }
        }
      }).observe(settingsSec, { attributes: true, attributeFilter: ["class", "data-signed-in"] });
    }

    if (typeof window !== "undefined") {
      window.addEventListener("pagehide", clearEphemeralSecrets);
    }
  }

  window.OmniAgentsHub = Object.freeze({
    init: boot,
    openHub,
    selectSubTab,
    loadApiKeys,
    loadOAuthAndRelays,
    loadOpenApiAndCatalog,
    getClientConfigs: buildClientConfigs,
    getAgentSkillMarkdown: () => AGENT_SKILL_MARKDOWN,
    clearEphemeralSecrets,
  });

  if (typeof window !== "undefined") {
    window.addEventListener("omni:app-hooks-ready", () => {
      boot();
      if (isSignedIn()) {
        void loadApiKeys();
        void loadOAuthAndRelays();
      }
      renderSettingsSummaryCard();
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
