/* OmniSocial Phase 0 Channel Connect, Dynamic platform_meta, Full IANA Timezones & Creation Method Badges.
   Strict zero-CDN CSP: zero inline styles, zero inline event handlers, zero external script/font URLs.
   Direct API secrets are never persisted in localStorage or sessionStorage. */
(() => {
  "use strict";

  const CREATION_METHOD_LABELS = Object.freeze({
    ui: "UI",
    mcp: "MCP",
    cli: "CLI",
    api: "API",
    rss: "RSS",
    copilot: "Copilot",
    import: "Import",
    automation: "Automation",
  });

  const COMMON_TIMEZONES = Object.freeze([
    { id: "Asia/Karachi", label: "Pakistan (Asia/Karachi)" },
    { id: "Asia/Dubai", label: "Dubai (Asia/Dubai)" },
    { id: "Europe/London", label: "London (Europe/London)" },
    { id: "America/New_York", label: "New York (America/New_York)" },
    { id: "America/Los_Angeles", label: "Los Angeles (America/Los_Angeles)" },
    { id: "UTC", label: "UTC" },
  ]);

  const FALLBACK_IANA_ZONES = Object.freeze([
    "Africa/Cairo", "Africa/Johannesburg", "Africa/Lagos", "Africa/Nairobi",
    "America/Anchorage", "America/Argentina/Buenos_Aires", "America/Bogota",
    "America/Chicago", "America/Denver", "America/Halifax", "America/Lima",
    "America/Los_Angeles", "America/Mexico_City", "America/New_York",
    "America/Phoenix", "America/Santiago", "America/Sao_Paulo", "America/Toronto",
    "America/Vancouver", "Asia/Bangkok", "Asia/Dhaka", "Asia/Dubai",
    "Asia/Hong_Kong", "Asia/Jakarta", "Asia/Jerusalem", "Asia/Karachi",
    "Asia/Kathmandu", "Asia/Kolkata", "Asia/Kuala_Lumpur", "Asia/Manila",
    "Asia/Riyadh", "Asia/Seoul", "Asia/Shanghai", "Asia/Singapore",
    "Asia/Taipei", "Asia/Tehran", "Asia/Tokyo", "Atlantic/Reykjavik",
    "Australia/Adelaide", "Australia/Brisbane", "Australia/Melbourne",
    "Australia/Perth", "Australia/Sydney", "Europe/Amsterdam", "Europe/Athens",
    "Europe/Berlin", "Europe/Brussels", "Europe/Dublin", "Europe/Helsinki",
    "Europe/Istanbul", "Europe/Lisbon", "Europe/London", "Europe/Madrid",
    "Europe/Moscow", "Europe/Paris", "Europe/Prague", "Europe/Rome",
    "Europe/Stockholm", "Europe/Vienna", "Europe/Warsaw", "Europe/Zurich",
    "Pacific/Auckland", "Pacific/Honolulu", "UTC",
  ]);

  const TZ_ALIASES = Object.freeze({
    pkt: "Asia/Karachi",
    karachi: "Asia/Karachi",
    karachi_pakistan: "Asia/Karachi",
    pakistan_time: "Asia/Karachi",
    "pakistan time": "Asia/Karachi",
    "pkt (utc+5)": "Asia/Karachi",
    "asia/karachi (pkt)": "Asia/Karachi",
    "utc+5": "Asia/Karachi",
    "utc+05:00": "Asia/Karachi",
    "gmt+5": "Asia/Karachi",
    dubai: "Asia/Dubai",
    dubai_uae: "Asia/Dubai",
    "dubai time": "Asia/Dubai",
    "utc+4": "Asia/Dubai",
    "utc+04:00": "Asia/Dubai",
    london: "Europe/London",
    london_uk: "Europe/London",
    nyc: "America/New_York",
    new_york: "America/New_York",
    new_york_usa: "America/New_York",
    los_angeles: "America/Los_Angeles",
    los_angeles_usa: "America/Los_Angeles",
    la: "America/Los_Angeles",
    gmt: "UTC",
    utc: "UTC",
    "utc+0": "UTC",
    "utc+00:00": "UTC",
  });

  const TIER_LABELS = Object.freeze({
    1: "Tier 1 · $0 Direct",
    2: "Tier 2 · OAuth",
    3: "Tier 3 · Bridge",
    4: "Tier 4 · Manual",
  });

  const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F-\u009F]/;
  const CONTROL_CHARS_G_RE = /[\u0000-\u001F\u007F-\u009F]/g;

  const FALLBACK_CATALOG = Object.freeze([
    {
      id: "bluesky",
      label: "Bluesky",
      tier: 1,
      authMode: "direct",
      editorMode: "plain",
      maxChars: 300,
      directSupported: true,
      handlePlaceholder: "you.bsky.social",
      description: "Official zero-audit ATProto API ($0/mo). Use an App Password, never your main password.",
      directFields: [
        { key: "identifier", label: "Handle or DID", type: "text", required: true, placeholder: "you.bsky.social", secret: false },
        { key: "appPassword", label: "App password", type: "password", required: true, placeholder: "xxxx-xxxx-xxxx-xxxx", secret: true, hint: "Create in Bluesky Settings -> Privacy & Security -> App Passwords." },
        { key: "serviceUrl", label: "PDS service URL (optional)", type: "url", required: false, placeholder: "https://bsky.social", secret: false },
      ],
      platformMetaSchema: {
        type: "object",
        properties: {
          langs: { type: "array", items: { type: "string" }, title: "Languages (BCP-47, comma-separated)", description: "Up to 3 language codes, e.g. en, ur", placeholder: "en" },
          alt_text: { type: "string", title: "Media alt text", description: "Accessibility description for attached media", maxLength: 1000, placeholder: "Describe the image" },
        },
      },
    },
    {
      id: "mastodon",
      label: "Mastodon",
      tier: 1,
      authMode: "direct",
      editorMode: "plain",
      maxChars: 500,
      directSupported: true,
      handlePlaceholder: "@you@mastodon.social",
      description: "Official Mastodon REST API v1 ($0/mo) for any public HTTPS fediverse instance.",
      directFields: [
        { key: "instanceUrl", label: "Instance URL", type: "url", required: true, placeholder: "https://mastodon.social", secret: false },
        { key: "accessToken", label: "Access token", type: "password", required: true, placeholder: "Paste Mastodon app access token", secret: true, hint: "Generate under Preferences -> Development -> New application (write:statuses)." },
        { key: "visibility", label: "Default visibility", type: "select", required: false, options: ["public", "unlisted", "private", "direct"], defaultValue: "public", secret: false },
        { key: "maxChars", label: "Instance character limit (optional)", type: "number", required: false, placeholder: "500", min: 1, max: 100000, secret: false },
      ],
      platformMetaSchema: {
        type: "object",
        properties: {
          visibility: { type: "string", enum: ["public", "unlisted", "private", "direct"], title: "Post visibility", description: "Overrides the connection default visibility" },
          spoiler_text: { type: "string", title: "Content warning (spoiler text)", maxLength: 500, placeholder: "Optional warning header" },
          language: { type: "string", title: "Language (ISO-639)", maxLength: 16, placeholder: "en" },
        },
      },
    },
    {
      id: "telegram",
      label: "Telegram Channel",
      tier: 1,
      authMode: "direct",
      editorMode: "html",
      maxChars: 4096,
      directSupported: true,
      handlePlaceholder: "@yourchannel",
      description: "Official Telegram Bot API ($0/mo). Add your BotFather bot as a channel administrator.",
      directFields: [
        { key: "botToken", label: "Bot token", type: "password", required: true, placeholder: "123456789:ABCdef...", secret: true, hint: "Issued by @BotFather in format <bot_id>:<secret>." },
        { key: "chatId", label: "Channel username or numeric chat ID", type: "text", required: true, placeholder: "@yourchannel or -1001234567890", secret: false },
        { key: "disableWebPagePreview", label: "Disable link previews by default", type: "checkbox", required: false, default: false, secret: false },
      ],
      platformMetaSchema: {
        type: "object",
        properties: {
          parse_mode: { type: "string", enum: ["", "HTML", "MarkdownV2", "Markdown"], title: "Parse mode", description: "Leave default for plain text" },
          disable_web_page_preview: { type: "boolean", title: "Disable web page preview" },
          disable_notification: { type: "boolean", title: "Send silently" },
        },
      },
    },
    {
      id: "discord",
      label: "Discord",
      tier: 1,
      authMode: "direct",
      editorMode: "markdown",
      maxChars: 2000,
      directSupported: true,
      handlePlaceholder: "announcements",
      description: "Official Discord Incoming Webhook ($0/mo). Zero OAuth app review required.",
      directFields: [
        { key: "webhookUrl", label: "Incoming webhook URL", type: "password", required: true, placeholder: "https://discord.com/api/webhooks/...", secret: true, hint: "Server Settings -> Integrations -> Webhooks -> Copy Webhook URL." },
        { key: "username", label: "Default display name (optional)", type: "text", required: false, placeholder: "OmniSocial Updates", secret: false },
        { key: "avatarUrl", label: "Default avatar HTTPS URL (optional)", type: "url", required: false, placeholder: "https://example.com/avatar.png", secret: false },
      ],
      platformMetaSchema: {
        type: "object",
        properties: {
          username: { type: "string", title: "Override webhook username", maxLength: 80, placeholder: "Release Bot" },
          thread_name: { type: "string", title: "Forum thread title", maxLength: 100, placeholder: "Optional thread name for forum channels" },
          avatar_url: { type: "string", format: "uri", title: "Override avatar URL", maxLength: 2048, placeholder: "https://example.com/avatar.png" },
        },
      },
    },
    {
      id: "wordpress",
      label: "WordPress",
      tier: 1,
      authMode: "direct",
      editorMode: "html",
      maxChars: 70000,
      directSupported: true,
      handlePlaceholder: "blog.example.com",
      description: "Official WordPress REST API v2 ($0/mo) with native Application Passwords.",
      directFields: [
        { key: "siteUrl", label: "WordPress site URL", type: "url", required: true, placeholder: "https://blog.example.com", secret: false },
        { key: "username", label: "WordPress username", type: "text", required: true, placeholder: "editor", secret: false },
        { key: "appPassword", label: "Application password", type: "password", required: true, placeholder: "xxxx xxxx xxxx xxxx", secret: true, hint: "Users -> Profile -> Application Passwords in wp-admin." },
        { key: "status", label: "Default WordPress status", type: "select", required: false, options: ["draft", "publish"], default: "draft", secret: false },
      ],
      platformMetaSchema: {
        type: "object",
        properties: {
          title: { type: "string", title: "Post title", description: "Required before direct WordPress publishing", maxLength: 500, placeholder: "How we built a zero-cost social scheduler" },
          status: { type: "string", enum: ["draft", "publish"], title: "WordPress publish status", description: "Overrides connection default (draft is safest)" },
          excerpt: { type: "string", title: "Excerpt", format: "textarea", maxLength: 2000, placeholder: "Optional short summary" },
          categories: { type: "array", items: { type: "integer", minimum: 1 }, title: "Category IDs (comma-separated integers)", placeholder: "1, 4" },
          tags: { type: "array", items: { type: "integer", minimum: 1 }, title: "Tag IDs (comma-separated integers)", placeholder: "10, 12" },
        },
      },
    },
    {
      id: "devto",
      label: "Dev.to",
      tier: 1,
      authMode: "direct",
      editorMode: "markdown",
      maxChars: 70000,
      directSupported: true,
      handlePlaceholder: "@yourhandle",
      description: "Official Forem / Dev.to REST API v1 ($0/mo) using a free user API key.",
      directFields: [
        { key: "apiKey", label: "Dev.to API key", type: "password", required: true, placeholder: "Paste Dev.to API key", secret: true, hint: "Settings -> Extensions -> DEV Community API Keys." },
        { key: "published", label: "Publish live immediately (unchecked saves as draft)", type: "checkbox", required: false, default: false, secret: false },
      ],
      platformMetaSchema: {
        type: "object",
        properties: {
          title: { type: "string", title: "Article title", description: "Required before direct Dev.to publishing", maxLength: 256, placeholder: "Shipping local-first tools in 2026" },
          tags: { type: "array", items: { type: "string" }, title: "Tags (up to 4 lowercase alphanumeric)", placeholder: "javascript, webdev, opensource" },
          published: { type: "boolean", title: "Publish article immediately (unchecked keeps draft)" },
          canonical_url: { type: "string", format: "uri", title: "Canonical URL", placeholder: "https://example.com/blog/original-post" },
          series: { type: "string", title: "Series name", maxLength: 128, placeholder: "Optional article series" },
          description: { type: "string", title: "Meta description", maxLength: 500, placeholder: "Short SEO summary" },
          main_image: { type: "string", format: "uri", title: "Cover image URL", placeholder: "https://example.com/cover.png" },
        },
      },
    },
    {
      id: "hashnode",
      label: "Hashnode",
      tier: 1,
      authMode: "direct",
      editorMode: "markdown",
      maxChars: 70000,
      directSupported: true,
      handlePlaceholder: "yourblog.hashnode.dev",
      description: "Official Hashnode GraphQL API ($0/mo) with Personal Access Token.",
      directFields: [
        { key: "accessToken", label: "Personal access token", type: "password", required: true, placeholder: "Paste Hashnode PAT", secret: true, hint: "Account Settings -> Developer -> Generate New Token." },
        { key: "publicationId", label: "Publication ID", type: "text", required: true, placeholder: "65a1b2c3d4e5f6a7b8c9d0e1", secret: false },
      ],
      platformMetaSchema: {
        type: "object",
        properties: {
          title: { type: "string", title: "Post title", description: "Required before direct Hashnode publishing", maxLength: 500, placeholder: "Article headline" },
          subtitle: { type: "string", title: "Subtitle", maxLength: 500, placeholder: "Optional subtitle" },
          tags: { type: "array", items: { type: "string" }, title: "Tag slugs (up to 5, comma-separated)", placeholder: "javascript, web-development" },
          canonical_url: { type: "string", format: "uri", title: "Original canonical URL", placeholder: "https://example.com/original" },
          cover_image: { type: "string", format: "uri", title: "Cover image URL", placeholder: "https://example.com/cover.png" },
        },
      },
    },
    {
      id: "listmonk",
      label: "Listmonk",
      tier: 1,
      authMode: "direct",
      editorMode: "markdown",
      maxChars: 70000,
      directSupported: true,
      handlePlaceholder: "newsletter",
      description: "Self-hosted Listmonk REST API ($0/mo). Safely creates campaign drafts without auto-blasting.",
      directFields: [
        { key: "instanceUrl", label: "Listmonk instance URL", type: "url", required: true, placeholder: "https://newsletter.example.com", secret: false },
        { key: "username", label: "API username", type: "text", required: true, placeholder: "api-user", secret: false },
        { key: "password", label: "API token or password", type: "password", required: true, placeholder: "Paste Listmonk API token", secret: true },
        { key: "listIds", label: "Default list IDs (comma-separated integers)", type: "text", valueType: "int_array", required: false, placeholder: "1, 2", secret: false },
        { key: "contentType", label: "Default content format", type: "select", required: false, options: ["markdown", "html", "richtext", "plain"], default: "markdown", secret: false },
        { key: "fromEmail", label: "From email (optional)", type: "text", required: false, placeholder: "Newsletter <news@example.com>", secret: false },
      ],
      platformMetaSchema: {
        type: "object",
        properties: {
          subject: { type: "string", title: "Email subject line", description: "Required before Listmonk campaign creation", maxLength: 256, placeholder: "Weekly product notes" },
          name: { type: "string", title: "Campaign name (optional)", maxLength: 256, placeholder: "Defaults to subject if blank" },
          list_ids: { type: "array", items: { type: "integer", minimum: 1 }, title: "Subscriber list IDs (comma-separated integers)", placeholder: "1, 2" },
          content_type: { type: "string", enum: ["markdown", "html", "richtext", "plain"], title: "Content format" },
          type: { type: "string", enum: ["regular", "optin"], title: "Campaign type" },
          from_email: { type: "string", title: "From email override", maxLength: 256, placeholder: "Newsletter <news@example.com>" },
          template_id: { type: "integer", minimum: 1, title: "Template ID", placeholder: "1" },
          tags: { type: "array", items: { type: "string" }, title: "Campaign tags (comma-separated)", placeholder: "weekly, product" },
        },
      },
    },
    {
      id: "slack",
      label: "Slack",
      tier: 1,
      authMode: "direct",
      editorMode: "markdown",
      maxChars: 40000,
      directSupported: true,
      handlePlaceholder: "team-updates",
      description: "Official Slack Incoming Webhooks ($0/mo on all plans; zero OAuth app review).",
      directFields: [
        { key: "webhookUrl", label: "Slack incoming webhook URL", type: "password", required: true, placeholder: "https://hooks.slack.com/services/T000/B000/XXX", secret: true, hint: "Create a Slack App -> Incoming Webhooks -> Add New Webhook to Workspace." },
        { key: "unfurlLinks", label: "Unfurl link previews", type: "checkbox", required: false, default: true, secret: false },
      ],
      platformMetaSchema: {
        type: "object",
        properties: {
          thread_ts: { type: "string", title: "Thread timestamp (optional)", maxLength: 64, placeholder: "1710000000.000100" },
          unfurl_links: { type: "boolean", title: "Unfurl links in message" },
          alt_text: { type: "string", title: "Image alt text", maxLength: 2000, placeholder: "Attachment description" },
        },
      },
    },
    {
      id: "lemmy",
      label: "Lemmy",
      tier: 1,
      authMode: "direct",
      editorMode: "markdown",
      maxChars: 50000,
      directSupported: true,
      handlePlaceholder: "@you@lemmy.world",
      description: "Official federated Lemmy API v3 ($0/mo) with instance URL and Bearer JWT.",
      directFields: [
        { key: "instanceUrl", label: "Lemmy instance URL", type: "url", required: true, placeholder: "https://lemmy.world", secret: false },
        { key: "jwt", label: "Bearer JWT", type: "password", required: true, placeholder: "Paste Lemmy API v3 JWT", secret: true },
        { key: "communityId", label: "Default community ID (optional integer)", type: "number", required: false, placeholder: "12345", min: 1, secret: false },
        { key: "nsfw", label: "Mark posts NSFW by default", type: "checkbox", required: false, default: false, secret: false },
      ],
      platformMetaSchema: {
        type: "object",
        properties: {
          title: { type: "string", title: "Post title", description: "Required before direct Lemmy publishing", maxLength: 200, placeholder: "Release announcement" },
          community_id: { type: "integer", minimum: 1, title: "Community ID", description: "Positive integer ID (overrides default)", placeholder: "12345" },
          url: { type: "string", format: "uri", title: "Link URL (optional)", placeholder: "https://example.com/release" },
          nsfw: { type: "boolean", title: "Mark post as NSFW" },
          language_id: { type: "integer", minimum: 1, title: "Language ID (optional)", placeholder: "37" },
        },
      },
    },
    {
      id: "nostr",
      label: "Nostr",
      tier: 1,
      authMode: "direct",
      editorMode: "plain",
      maxChars: 100000,
      directSupported: true,
      handlePlaceholder: "npub1...",
      description: "Decentralized NIP-01 Nostr relays ($0/mo). Sign events server-side with an encrypted nsec private key and wss:// relays.",
      directFields: [
        { key: "nsec", label: "Private key (nsec1... or 64-char hex)", type: "password", required: true, placeholder: "nsec1...", secret: true, hint: "Encrypted server-side with AES-256-GCM. Never stored in browser storage." },
        { key: "relays", label: "Relay URLs (comma-separated wss://)", type: "text", valueType: "wss_csv", required: false, placeholder: "wss://relay.damus.io, wss://nos.lol", secret: false, hint: "Defaults to wss://relay.damus.io, wss://nos.lol when left blank." },
      ],
      platformMetaSchema: {
        type: "object",
        properties: {
          relays: { type: "array", items: { type: "string" }, title: "Override relays (comma-separated wss://)", placeholder: "wss://relay.damus.io, wss://nos.lol" },
          hashtags: { type: "array", items: { type: "string" }, title: "Hashtags (comma-separated)", placeholder: "nostr, opensource" },
          content_warning: { type: "string", title: "Content warning (NIP-36)", maxLength: 200, placeholder: "Optional warning reason" },
          reply_to: { type: "string", title: "Reply to event ID (64-char hex)", maxLength: 64, placeholder: "Optional 64-character hex event ID" },
        },
      },
    },
    { id: "instagram", label: "Instagram", tier: 2, authMode: "oauth2", editorMode: "standard", maxChars: 2200, directSupported: false, description: "Connect via approved provider bridge or native OAuth2 (Phase 4)." },
    { id: "facebook_page", label: "Facebook Page", tier: 2, authMode: "oauth2", editorMode: "standard", maxChars: 63206, directSupported: false, description: "Connect a Facebook Page via provider bridge or native OAuth2 (Phase 4)." },
    { id: "linkedin_profile", label: "LinkedIn Profile", tier: 2, authMode: "oauth2", editorMode: "standard", maxChars: 3000, directSupported: false, description: "Connect via provider bridge or native OAuth2 (Phase 4)." },
    { id: "linkedin_page", label: "LinkedIn Page", tier: 2, authMode: "oauth2", editorMode: "standard", maxChars: 3000, directSupported: false, description: "Connect a LinkedIn Company Page separately from your profile." },
    { id: "youtube", label: "YouTube", tier: 2, authMode: "oauth2", editorMode: "standard", maxChars: 5000, directSupported: false, description: "Connect via provider bridge or native Google OAuth2 (Phase 4)." },
    { id: "tiktok", label: "TikTok", tier: 2, authMode: "oauth2", editorMode: "plain", maxChars: 2200, directSupported: false, description: "Connect via provider bridge or native TikTok OAuth2 (Phase 4)." },
    { id: "threads", label: "Threads", tier: 2, authMode: "oauth2", editorMode: "plain", maxChars: 500, directSupported: false, description: "Connect via provider bridge or native Meta Threads OAuth2 (Phase 4)." },
    { id: "pinterest", label: "Pinterest", tier: 2, authMode: "oauth2", editorMode: "plain", maxChars: 500, directSupported: false, description: "Requires a Pinterest Business account and target board." },
    { id: "snapchat", label: "Snapchat", tier: 2, authMode: "aggregator", editorMode: "plain", maxChars: 250, directSupported: false, description: "Requires a public Snapchat profile." },
    { id: "reddit", label: "Reddit", tier: 2, authMode: "oauth2", editorMode: "markdown", maxChars: 40000, directSupported: false, description: "Plan posts here; native Reddit OAuth2 lands in Phase 4." },
    { id: "gbp", label: "Google Business Profile", tier: 2, authMode: "oauth2", editorMode: "plain", maxChars: 1500, directSupported: false, description: "Requires a verified business location (1,500 character limit)." },
    { id: "tumblr", label: "Tumblr", tier: 2, authMode: "oauth2", editorMode: "html", maxChars: 4096, directSupported: false, description: "Connect your Tumblr blog via provider bridge or OAuth2 (Phase 4)." },
    { id: "whatsapp", label: "WhatsApp Business", tier: 2, authMode: "manual", editorMode: "plain", maxChars: 4096, directSupported: false, description: "Messaging and templates only — use WhatsApp Automation rather than feed posts." },
    { id: "facebook_group", label: "Facebook Group", tier: 4, authMode: "manual", editorMode: "plain", maxChars: 63206, directSupported: false, description: "Meta Graph API v19+ removed publish_to_groups. Draft here and post manually." },
    { id: "x", label: "X (Twitter)", tier: 4, authMode: "manual", editorMode: "plain", maxChars: 280, directSupported: false, description: "X retired its ongoing $0 API tier. Publish manually or via an approved bridge / BYO credits." },
    { id: "medium", label: "Medium", tier: 4, authMode: "manual", editorMode: "markdown", maxChars: 70000, directSupported: false, description: "Medium discontinued new self-serve Integration Tokens. Draft here and publish manually or import Markdown." },
  ]);

  const SLUG_TO_DISPLAY = new Map(FALLBACK_CATALOG.map((c) => [c.id, c.label]));
  const DISPLAY_TO_SLUG = new Map(FALLBACK_CATALOG.map((c) => [c.label.toLowerCase(), c.id]));

  // Runtime state
  let initialized = false;
  let hooks = null;
  let catalog = FALLBACK_CATALOG.map(cloneCatalogEntry);
  let catalogLoadedFromServer = "";
  let directConnections = [];
  let directLoadSeq = 0;
  let activeTierFilter = "1"; // "1" | "all" | "2" | "4"
  let testFeedbackById = new Map(); // id -> { state: "ok"|"err"|"busy", text: string }
  let activeDialog = null;
  let activeDialogOpener = null;
  let metaState = {};
  let metaPlatformSlug = "";
  let ianaLookupCache = null;

  function cloneCatalogEntry(entry) {
    return {
      ...entry,
      directFields: Array.isArray(entry.directFields)
        ? entry.directFields.map((f) => ({ ...f, ...(Array.isArray(f.options) ? { options: f.options.slice() } : {}) }))
        : [],
      platformMetaSchema: entry.platformMetaSchema
        ? JSON.parse(JSON.stringify(entry.platformMetaSchema))
        : null,
    };
  }

  function escHtml(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null && text !== "") node.textContent = String(text);
    return node;
  }

  function normKey(v) {
    return String(v || "")
      .trim()
      .toLowerCase()
      .replace(/[()]/g, " ")
      .replace(/[\s./-]+/g, "_")
      .replace(/^_+|_+$/g, "");
  }

  const EXTRA_SLUG_ALIASES = Object.freeze({
    bsky: "bluesky",
    atproto: "bluesky",
    fediverse: "mastodon",
    telegram_channel: "telegram",
    wp: "wordpress",
    wp_blog: "wordpress",
    wordpress_org: "wordpress",
    wordpress_com: "wordpress",
    dev_to: "devto",
    forem: "devto",
    hashnode_blog: "hashnode",
    listmonk_newsletter: "listmonk",
    slack_webhook: "slack",
    lemmy_community: "lemmy",
    nostr_relay: "nostr",
    nip01: "nostr",
    damus: "nostr",
    primal: "nostr",
    medium_blog: "medium",
    facebook: "facebook_page",
    fb: "facebook_page",
    fb_page: "facebook_page",
    fb_group: "facebook_group",
    linkedin: "linkedin_profile",
    li: "linkedin_profile",
    li_profile: "linkedin_profile",
    li_page: "linkedin_page",
    ig: "instagram",
    yt: "youtube",
    tt: "tiktok",
    twitter: "x",
    x_twitter: "x",
    google_business_profile: "gbp",
    google_business: "gbp",
    googlebusiness: "gbp",
    gmb: "gbp",
    whatsapp_business: "whatsapp",
  });

  function resolveSlug(nameOrSlug) {
    const raw = String(nameOrSlug || "").trim();
    if (!raw) return "";
    const lower = raw.toLowerCase();
    if (SLUG_TO_DISPLAY.has(lower)) return lower;
    if (DISPLAY_TO_SLUG.has(lower)) return DISPLAY_TO_SLUG.get(lower);
    const key = normKey(raw);
    if (SLUG_TO_DISPLAY.has(key)) return key;
    if (Object.hasOwn(EXTRA_SLUG_ALIASES, key)) return EXTRA_SLUG_ALIASES[key];
    return "";
  }

  function findChannel(nameOrSlug) {
    const slug = resolveSlug(nameOrSlug);
    if (!slug) return null;
    return catalog.find((c) => c.id === slug) || null;
  }

  function tierLabelFor(tier) {
    return TIER_LABELS[Number(tier)] || "Tier 4 · Manual";
  }

  // ---------- IANA Timezone Support (PZ-069) ----------

  function getSupportedIanaZones() {
    try {
      if (typeof Intl !== "undefined" && typeof Intl.supportedValuesOf === "function") {
        const list = Intl.supportedValuesOf("timeZone");
        if (Array.isArray(list) && list.length > 0) {
          return list.includes("UTC") ? list : [...list, "UTC"];
        }
      }
    } catch {
      // Fallback below
    }
    return [...FALLBACK_IANA_ZONES];
  }

  function getIanaLookup() {
    if (ianaLookupCache) return ianaLookupCache;
    const map = new Map();
    for (const tz of getSupportedIanaZones()) {
      map.set(tz.toLowerCase(), tz);
      map.set(tz.toLowerCase().replace(/\//g, "_"), tz);
    }
    ianaLookupCache = map;
    return map;
  }

  function isValidTimeZone(tz) {
    if (typeof tz !== "string") return false;
    const clean = tz.trim();
    if (!clean || clean !== tz || clean.length > 80 || CONTROL_CHARS_RE.test(clean)) return false;
    if (clean === "UTC") return true;
    try {
      new Intl.DateTimeFormat("en-US", { timeZone: clean });
      return true;
    } catch {
      return false;
    }
  }

  function normalizeTimeZone(raw, fallback = "Asia/Karachi") {
    if (typeof raw !== "string") return fallback;
    const trimmed = raw.trim();
    if (!trimmed || trimmed.length > 80 || CONTROL_CHARS_RE.test(trimmed)) return fallback;
    const key = trimmed.toLowerCase().replace(/\s*\/\s*/g, "/").replace(/[\s-]+/g, "_");
    const rawKey = trimmed.toLowerCase().replace(/\s+/g, " ");
    if (Object.hasOwn(TZ_ALIASES, key)) return TZ_ALIASES[key];
    if (Object.hasOwn(TZ_ALIASES, rawKey)) return TZ_ALIASES[rawKey];
    const lookup = getIanaLookup();
    if (lookup.has(trimmed.toLowerCase())) return lookup.get(trimmed.toLowerCase());
    if (lookup.has(key)) return lookup.get(key);
    if (isValidTimeZone(trimmed)) return trimmed;
    return fallback;
  }

  function detectLocalTimeZone() {
    try {
      const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (detected && isValidTimeZone(detected)) return detected;
    } catch {
      // Ignore environments without resolvedOptions
    }
    return "";
  }

  function formatUtcOffset(zone) {
    try {
      const now = new Date();
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: zone,
        timeZoneName: "shortOffset",
      }).formatToParts(now);
      const offsetPart = parts.find((p) => p.type === "timeZoneName")?.value || "";
      if (offsetPart === "GMT" || offsetPart === "UTC") return "UTC+00:00";
      const m = /^(?:GMT|UTC)([+-])(\d{1,2})(?::?(\d{2}))?$/.exec(offsetPart);
      if (m) {
        const sign = m[1] === "-" ? "\u2212" : "+";
        const hh = m[2].padStart(2, "0");
        const mm = (m[3] || "00").padStart(2, "0");
        return `UTC${sign}${hh}:${mm}`;
      }
      return offsetPart;
    } catch {
      return "";
    }
  }

  function formatTimeZoneOptionLabel(zone, { isLocal = false, presetLabel = "" } = {}) {
    if (zone === "UTC") return isLocal ? "Local — UTC (UTC+00:00)" : "UTC (UTC+00:00)";
    const offset = formatUtcOffset(zone);
    const base = presetLabel || zone.replace(/_/g, " ");
    const prefix = isLocal ? "Local — " : "";
    return offset ? `${prefix}${base} (${offset})` : `${prefix}${base}`;
  }

  function ensureTimeZoneOption(tz) {
    const sel = document.getElementById("p-tz");
    if (!sel || !tz) return "";
    const resolved = normalizeTimeZone(tz, "");
    if (!resolved) return "";
    if ([...sel.options].some((o) => o.value === resolved)) return resolved;
    const opt = document.createElement("option");
    opt.value = resolved;
    opt.textContent = formatTimeZoneOptionLabel(resolved);
    const allGroup = sel.querySelector('optgroup[data-tz-group="all"]');
    if (allGroup) allGroup.appendChild(opt);
    else sel.appendChild(opt);
    return resolved;
  }

  function initTimeZones() {
    const sel = document.getElementById("p-tz");
    if (!sel || sel.dataset.ianaUpgraded === "1") return;
    const currentValue = sel.value || "Asia/Karachi";
    const localZone = detectLocalTimeZone();
    const allZones = getSupportedIanaZones().slice().sort((a, b) => a.localeCompare(b));
    const pinned = [];
    const seen = new Set();

    if (localZone && !seen.has(localZone)) {
      const preset = COMMON_TIMEZONES.find((c) => c.id === localZone);
      pinned.push({
        value: localZone,
        text: formatTimeZoneOptionLabel(localZone, { isLocal: true, presetLabel: preset?.label || "" }),
      });
      seen.add(localZone);
    }
    for (const item of COMMON_TIMEZONES) {
      if (seen.has(item.id)) continue;
      pinned.push({
        value: item.id,
        text: formatTimeZoneOptionLabel(item.id, { presetLabel: item.label }),
      });
      seen.add(item.id);
    }

    const frag = document.createDocumentFragment();
    const commonGroup = document.createElement("optgroup");
    commonGroup.label = localZone ? "Detected & common" : "Common time zones";
    commonGroup.dataset.tzGroup = "common";
    for (const item of pinned) {
      const opt = document.createElement("option");
      opt.value = item.value;
      opt.textContent = item.text;
      commonGroup.appendChild(opt);
    }
    frag.appendChild(commonGroup);

    const allGroup = document.createElement("optgroup");
    allGroup.label = "All IANA time zones";
    allGroup.dataset.tzGroup = "all";
    for (const zone of allZones) {
      if (seen.has(zone)) continue;
      seen.add(zone);
      const opt = document.createElement("option");
      opt.value = zone;
      opt.textContent = formatTimeZoneOptionLabel(zone);
      allGroup.appendChild(opt);
    }
    frag.appendChild(allGroup);

    sel.replaceChildren(frag);
    sel.dataset.ianaUpgraded = "1";
    const restored = ensureTimeZoneOption(currentValue) || "Asia/Karachi";
    sel.value = restored;
  }

  // ---------- Creation Method Attribution Badge (PZ-066) ----------

  function normalizeCreationMethod(raw) {
    const key = String(raw || "ui").trim().toLowerCase();
    return Object.hasOwn(CREATION_METHOD_LABELS, key) ? key : "ui";
  }

  function renderCreationMethodBadge(method, { showUi = false } = {}) {
    const clean = normalizeCreationMethod(method);
    if (!method || (clean === "ui" && !showUi)) return "";
    const label = CREATION_METHOD_LABELS[clean];
    return `<span class="badge dc-method-badge" data-creation-method="${escHtml(clean)}" title="Created via ${escHtml(label)}">${escHtml(label)}</span>`;
  }

  function createCreationMethodBadgeNode(method, { showUi = false } = {}) {
    const clean = normalizeCreationMethod(method);
    if (!method || (clean === "ui" && !showUi)) return null;
    const label = CREATION_METHOD_LABELS[clean];
    const badge = el("span", "badge dc-method-badge", label);
    badge.dataset.creationMethod = clean;
    badge.title = "Created via " + label;
    return badge;
  }

  // ---------- Catalog Merge & Fetch ----------

  function normalizeSchemaFields(schema) {
    if (!schema) return [];
    if (Array.isArray(schema)) {
      return schema.filter((f) => f && typeof f === "object" && typeof f.key === "string" && f.key.trim());
    }
    if (typeof schema === "object" && schema.properties && typeof schema.properties === "object") {
      const reqSet = new Set(Array.isArray(schema.required) ? schema.required : []);
      return Object.entries(schema.properties).map(([key, prop]) => {
        const p = prop && typeof prop === "object" ? prop : {};
        const itemType = p.items && typeof p.items === "object" ? p.items.type : "";
        let fieldType = "text";
        if (Array.isArray(p.enum) && p.enum.length) fieldType = "select";
        else if (p.type === "boolean") fieldType = "boolean";
        else if (p.type === "integer" || p.type === "number") fieldType = "number";
        else if (p.type === "array" && (itemType === "integer" || itemType === "number")) fieldType = "int_list";
        else if (p.type === "array") fieldType = "string_list";
        else if (p.format === "uri" || /(?:url|uri)$/i.test(key)) fieldType = "url";
        else if (p.format === "textarea" || key === "excerpt" || key === "description") fieldType = "textarea";
        return {
          key,
          label: p.title || humanizeKey(key),
          type: fieldType,
          required: reqSet.has(key),
          options: Array.isArray(p.enum) ? p.enum : undefined,
          placeholder: p.placeholder || (Array.isArray(p.examples) && p.examples[0] ? String(p.examples[0]) : ""),
          hint: p.description || "",
          maxLength: Number.isInteger(p.maxLength) ? p.maxLength : undefined,
          min: typeof p.minimum === "number" ? p.minimum : (typeof p.min === "number" ? p.min : undefined),
          max: typeof p.maximum === "number" ? p.maximum : (typeof p.max === "number" ? p.max : undefined),
        };
      });
    }
    return [];
  }

  function humanizeKey(key) {
    return String(key || "")
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      .replace(/[_-]+/g, " ")
      .replace(/^\w/, (ch) => ch.toUpperCase());
  }

  function mergeServerCatalog(serverPlatforms) {
    if (!Array.isArray(serverPlatforms) || !serverPlatforms.length) return;
    const byId = new Map(FALLBACK_CATALOG.map((c) => [c.id, cloneCatalogEntry(c)]));
    for (const raw of serverPlatforms) {
      if (!raw || typeof raw !== "object") continue;
      const slug = resolveSlug(raw.id || raw.name || raw.label);
      if (!slug) continue;
      const base = byId.get(slug) || {
        id: slug,
        label: String(raw.label || raw.name || slug),
        tier: Number(raw.tier) || 4,
        authMode: String(raw.authMode || "manual"),
        editorMode: String(raw.editorMode || "plain"),
        maxChars: Number(raw.maxChars) || 2200,
        directSupported: Boolean(raw.directSupported),
        directFields: [],
        platformMetaSchema: null,
        description: "",
      };
      const mergedDirectFields = Array.isArray(raw.directFields) && raw.directFields.length
        ? raw.directFields.map((sf) => {
            const fallbackField = (base.directFields || []).find((bf) => bf.key === sf.key) || {};
            return {
              ...fallbackField,
              ...sf,
              secret: sf.secret !== undefined ? Boolean(sf.secret) : Boolean(fallbackField.secret || sf.type === "password"),
            };
          })
        : base.directFields;
      const mergedMetaSchema = raw.platformMetaSchema && typeof raw.platformMetaSchema === "object"
        ? mergeMetaSchema(base.platformMetaSchema, raw.platformMetaSchema)
        : base.platformMetaSchema;
      byId.set(slug, {
        ...base,
        label: String(raw.name || raw.label || base.label),
        tier: Number.isInteger(Number(raw.tier)) ? Number(raw.tier) : base.tier,
        authMode: typeof raw.authMode === "string" ? raw.authMode : base.authMode,
        editorMode: typeof raw.editorMode === "string" ? raw.editorMode : base.editorMode,
        maxChars: Number.isFinite(Number(raw.maxChars)) ? Number(raw.maxChars) : base.maxChars,
        directSupported: raw.directSupported !== undefined ? Boolean(raw.directSupported) : base.directSupported,
        description: typeof raw.description === "string" && raw.description.trim()
          ? raw.description.trim()
          : (typeof raw.reason === "string" && raw.reason.trim()
            ? raw.reason.trim()
            : (typeof raw.hint === "string" && raw.hint.trim() ? raw.hint.trim() : base.description)),
        directFields: mergedDirectFields,
        platformMetaSchema: mergedMetaSchema,
      });
    }
    catalog = [...byId.values()];
  }

  function mergeMetaSchema(baseSchema, serverSchema) {
    if (!serverSchema || typeof serverSchema !== "object") return baseSchema;
    if (!baseSchema || !baseSchema.properties || !serverSchema.properties) return serverSchema;
    const props = {};
    for (const [k, v] of Object.entries(serverSchema.properties)) {
      props[k] = { ...(baseSchema.properties[k] || {}), ...(v || {}) };
    }
    return { ...baseSchema, ...serverSchema, properties: props };
  }

  function safeServerBaseUrl() {
    const be = hooks?.getBackend?.() || (typeof window !== "undefined" ? window.__omniBackend : null);
    const raw = String(be?.url || "").trim().replace(/\/$/, "");
    if (!raw) return "";
    try {
      const u = new URL(raw);
      const local = u.protocol === "http:" && ["localhost", "127.0.0.1"].includes(u.hostname);
      if ((u.protocol !== "https:" && !local) || u.username || u.password || u.search || u.hash) return "";
      return raw;
    } catch {
      return "";
    }
  }

  let catalogErrorMessage = "";

  async function loadCatalog() {
    const base = safeServerBaseUrl();
    if (!base || catalogLoadedFromServer === base) return catalog;
    const panel = document.getElementById("direct-connect-panel");
    panel?.setAttribute("aria-busy", "true");
    catalogErrorMessage = "";
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 8000);
      let res;
      try {
        res = await fetch(base + "/api/channels/catalog", {
          method: "GET",
          signal: ctrl.signal,
          headers: { Accept: "application/json" },
        });
      } finally {
        clearTimeout(timer);
      }
      if (!res || !res.ok) {
        catalogErrorMessage = "Using offline channel catalog because the server catalog could not be reached.";
        return catalog;
      }
      const data = await res.json().catch(() => null);
      const list = data && (Array.isArray(data.platforms) ? data.platforms : Array.isArray(data.channels) ? data.channels : null);
      if (list && list.length) {
        mergeServerCatalog(list);
        catalogLoadedFromServer = base;
        renderDirectConnectPanel();
        syncComposerMeta(document.getElementById("p-platform")?.value || "");
      }
    } catch {
      catalogErrorMessage = "Using offline channel catalog (server unreachable).";
    } finally {
      panel?.removeAttribute("aria-busy");
      if (catalogErrorMessage && panel && !panel.querySelector("#dc-catalog-alert")) {
        const alertEl = el("p", "mod-notice", catalogErrorMessage);
        alertEl.id = "dc-catalog-alert";
        alertEl.setAttribute("role", "alert");
        panel.prepend(alertEl);
      }
    }
    return catalog;
  }

  // ---------- Same-Origin Dynamic Parity Module Loader ----------

  const PARITY_MODULES = Object.freeze(["./composer-rich.js", "./automations-ui.js", "./agents-hub.js", "./trust-audit.js", "./media-studio.js", "./copilot-ui.js", "./i18n-rtl.js"]);
  const loadedModuleScripts = new Set();

  function loadParityModules(modulePaths = PARITY_MODULES) {
    if (typeof document === "undefined") return [];
    const target = document.head || document.body || document.documentElement;
    if (!target) return [];
    const loaded = [];
    for (const raw of Array.isArray(modulePaths) ? modulePaths : []) {
      const src = String(raw || "").trim();
      // Strict same-origin relative filename allowlist — zero inline scripts, zero external CDNs.
      if (!/^\.\/[a-z0-9._-]+\.js$/i.test(src)) continue;
      if (loadedModuleScripts.has(src)) continue;
      const name = src.slice(2);
      const existing = document.querySelector(`script[data-omni-module="${name}"]`)
        || [...document.scripts].find((s) => {
          const attr = s.getAttribute("src") || "";
          return attr === src || attr === name;
        });
      loadedModuleScripts.add(src);
      if (existing) continue;
      const script = document.createElement("script");
      script.defer = true;
      script.src = src;
      script.dataset.omniModule = name;
      target.appendChild(script);
      loaded.push(src);
    }
    return loaded;
  }

  // ---------- Direct Connections API ----------

  function isSignedIn() {
    return Boolean(hooks?.getBackend?.()?.token);
  }

  function canManageConnections() {
    return hooks?.canManage ? Boolean(hooks.canManage()) : true;
  }

  function activeWorkspaceId() {
    return hooks?.getWorkspaceId ? hooks.getWorkspaceId() : null;
  }

  function getDirectListForSlug(slug) {
    const source = directConnections.length
      ? directConnections
      : (hooks?.getConnections?.() || []).filter((c) => c && c.provider === "direct" && c.status === "connected");
    return source.filter((c) => c && c.status !== "disconnected" && resolveSlug(c.platform) === slug);
  }

  async function loadDirectConnections() {
    const seq = ++directLoadSeq;
    if (!isSignedIn() || !hooks?.beFetch) {
      directConnections = [];
      testFeedbackById.clear();
      renderDirectConnectPanel();
      return [];
    }
    const wsId = activeWorkspaceId();
    const qs = wsId ? "?workspace_id=" + encodeURIComponent(String(wsId)) : "";
    try {
      const data = await hooks.beFetch("/api/connections/direct" + qs);
      if (seq !== directLoadSeq) return directConnections;
      const rows = Array.isArray(data?.connections)
        ? data.connections
        : Array.isArray(data?.direct)
          ? data.direct
          : [];
      directConnections = rows;
    } catch {
      if (seq !== directLoadSeq) return directConnections;
      // Fallback to general connections list filtered to direct provider.
      directConnections = (hooks.getConnections?.() || []).filter(
        (c) => c && c.provider === "direct" && c.status !== "disconnected"
      );
    }
    renderDirectConnectPanel();
    return directConnections;
  }

  async function testDirectConnection(conn, statusEl, btn) {
    if (!conn || !conn.id || !hooks?.beFetch) return;
    btn.disabled = true;
    testFeedbackById.set(conn.id, { state: "busy", text: "Testing connection..." });
    if (statusEl) {
      statusEl.textContent = "Testing connection...";
      statusEl.dataset.state = "busy";
    }
    try {
      const res = await hooks.beFetch("/api/connections/direct/" + encodeURIComponent(String(conn.id)) + "/test", {
        method: "POST",
        body: "{}",
      });
      const ok = Boolean(res && (res.ok === true || res.reachable === true || res.verified === true));
      const detail = typeof res?.detail === "string" && res.detail.trim()
        ? res.detail.trim()
        : typeof res?.message === "string" && res.message.trim()
          ? res.message.trim()
          : ok
            ? "Connection verified."
            : (res?.error || "Connection test did not pass.");
      testFeedbackById.set(conn.id, { state: ok ? "ok" : "err", text: detail });
      if (statusEl) {
        statusEl.textContent = detail;
        statusEl.dataset.state = ok ? "ok" : "err";
      }
      hooks.toast?.(ok ? `${conn.platform} (${conn.handle}): ${detail}` : `Test failed: ${detail}`);
    } catch (err) {
      const msg = err?.message || "Connection test failed.";
      testFeedbackById.set(conn.id, { state: "err", text: msg });
      if (statusEl) {
        statusEl.textContent = msg;
        statusEl.dataset.state = "err";
      }
      hooks.toast?.("Test failed: " + msg);
    } finally {
      btn.disabled = false;
    }
  }

  async function disconnectDirectConnection(conn, btn) {
    if (!conn || !conn.id || !hooks?.beFetch) return;
    const confirmed = hooks.askConfirm
      ? await hooks.askConfirm(
          `Disconnect ${conn.platform} (${conn.handle})? Encrypted credentials will be deleted from the server immediately.`,
          { safeDefault: true, okLabel: "Disconnect" }
        )
      : true;
    if (!confirmed) return;
    btn.disabled = true;
    try {
      try {
        await hooks.beFetch("/api/connections/direct/" + encodeURIComponent(String(conn.id)), {
          method: "DELETE",
        });
      } catch (err) {
        if (err && (err.status === 404 || err.status === 405)) {
          await hooks.beFetch("/api/connections/" + encodeURIComponent(String(conn.id)), {
            method: "DELETE",
          });
        } else {
          throw err;
        }
      }
      testFeedbackById.delete(conn.id);
      hooks.toast?.(`Disconnected ${conn.platform} (${conn.handle}).`);
      await loadDirectConnections();
      await hooks.reloadConnections?.();
    } catch (err) {
      hooks.toast?.("Could not disconnect: " + (err?.message || "Server error."));
    } finally {
      btn.disabled = false;
    }
  }

  async function updateDirectConnection(conn, patch, statusEl) {
    if (!conn || !conn.id || !hooks?.beFetch) return null;
    if (statusEl) {
      statusEl.textContent = "Saving channel settings...";
      statusEl.dataset.state = "busy";
    }
    try {
      const res = await hooks.beFetch("/api/connections/direct/" + encodeURIComponent(String(conn.id)), {
        method: "PATCH",
        body: JSON.stringify(patch || {}),
      });
      const updated = res?.connection && typeof res.connection === "object" ? res.connection : { ...conn, ...patch };
      directConnections = directConnections.map((c) => (c.id === conn.id ? { ...c, ...updated } : c));
      testFeedbackById.set(conn.id, { state: "ok", text: "Channel settings saved." });
      renderDirectConnectPanel();
      await hooks.reloadConnections?.();
      hooks.toast?.("Channel settings updated.");
      return updated;
    } catch (err) {
      const msg = err?.message || "Could not update channel settings.";
      testFeedbackById.set(conn.id, { state: "err", text: msg });
      if (statusEl) {
        statusEl.textContent = msg;
        statusEl.dataset.state = "err";
      }
      hooks.toast?.("Could not update channel: " + msg);
      return null;
    }
  }

  function getCustomersList() {
    const list = window.OmniAutomationsUI?.getCustomers?.();
    return Array.isArray(list) ? list : [];
  }

  function getActiveCustomerFilter() {
    return String(window.OmniAutomationsUI?.getActiveCustomerId?.() || "");
  }

  function customerNameById(customerId) {
    if (!customerId) return "";
    const hit = getCustomersList().find((c) => String(c.id) === String(customerId));
    return hit ? String(hit.name || "") : "";
  }

  // ---------- Direct Connect Panel UI (#s-connect & #s-accounts) ----------

  function renderAccountsConnectionStrip() {
    const section = document.getElementById("s-accounts");
    const workbench = section?.querySelector(".account-workbench");
    if (!section || !workbench) return;
    let strip = document.getElementById("accounts-conn-summary");
    if (!strip) {
      strip = el("div", "panel mb4");
      strip.id = "accounts-conn-summary";
      strip.setAttribute("role", "status");
      workbench.before(strip);
    }
    const signedIn = isSignedIn();
    const tier1 = catalog.filter((c) => c.directSupported);
    const connectedDirect = tier1.reduce((n, c) => n + getDirectListForSlug(c.id).length, 0);
    const serverConns = typeof hooks?.getConnections === "function" ? hooks.getConnections() : [];
    const verifiedCount = Array.isArray(serverConns)
      ? serverConns.filter((c) => c && c.status === "connected" && c.platform !== "Facebook Group").length
      : 0;
    strip.textContent = "";
    const row = el("div", "row");
    const info = el("div", "flex1");
    const title = el("strong", "", signedIn ? "Provider connections" : "Local browser accounts");
    const desc = el(
      "p",
      "sub",
      signedIn
        ? `${verifiedCount} verified provider connection${verifiedCount === 1 ? "" : "s"} · ${connectedDirect} direct ($0) channel${connectedDirect === 1 ? "" : "s"} ready.`
        : "Saved handles stay in this browser for drafting and manual copy. Sign in under Settings to verify OAuth or Direct ($0) auto-publishing."
    );
    info.append(title, desc);
    const btnRow = el("div", "row");
    const dcBtn = el("button", "ghost small", "Direct Connect ($0)");
    dcBtn.type = "button";
    dcBtn.id = "accounts-direct-connect-btn";
    dcBtn.addEventListener("click", () => {
      hooks?.openSection?.("connect");
      requestAnimationFrame(() => {
        const panel = document.getElementById("direct-connect-panel");
        const heading = document.getElementById("dc-panel-title");
        if (panel && !panel.hidden) {
          panel.scrollIntoView({ behavior: "smooth", block: "start" });
          heading?.focus();
        }
      });
    });
    btnRow.appendChild(dcBtn);
    if (!signedIn) {
      const signBtn = el("button", "ghost small", "Sign in to connect");
      signBtn.type = "button";
      signBtn.addEventListener("click", () => {
        if (typeof window.openSettings === "function") window.openSettings(true);
        else hooks?.openSection?.("settings");
      });
      btnRow.appendChild(signBtn);
    }
    row.append(info, btnRow);
    strip.appendChild(row);
  }

  function mountAccountsShortcut() {
    // FLOW-MAP V-11: Replace duplicate top-right button with inline connection status strip inside #s-accounts.
    renderAccountsConnectionStrip();
  }

  function ensureDirectConnectPanel() {
    let panel = document.getElementById("direct-connect-panel");
    if (panel) return panel;
    const section = document.getElementById("s-connect");
    if (!section) return null;
    panel = el("section", "panel dc-panel");
    panel.id = "direct-connect-panel";
    panel.setAttribute("aria-labelledby", "dc-panel-title");
    const anchor = document.getElementById("connect-context");
    if (anchor) anchor.after(panel);
    else section.appendChild(panel);
    return panel;
  }

  function renderDirectConnectPanel() {
    const panel = ensureDirectConnectPanel();
    if (!panel) return;
    const section = document.getElementById("s-connect");
    const scoped = Boolean(section && section.hasAttribute("data-account-scope"));
    panel.hidden = scoped;
    if (scoped) return;

    const signedIn = isSignedIn();
    const canManage = !signedIn || canManageConnections();
    const tier1Channels = catalog.filter((c) => c.directSupported);
    const tier2Channels = catalog.filter((c) => Number(c.tier) === 2);
    const tier4Channels = catalog.filter((c) => Number(c.tier) === 4);
    const connectedTier1Count = tier1Channels.filter((c) => getDirectListForSlug(c.id).length > 0).length;

    const frag = document.createDocumentFragment();

    // Header
    const head = el("div", "dc-head");
    const titleWrap = el("div");
    const h2 = el("h2", "", "Direct Connect ($0 API)");
    h2.id = "dc-panel-title";
    h2.tabIndex = -1;
    const sub = el(
      "p",
      "sub",
      "Connect open-protocol and webhook channels directly with app passwords, API keys, or webhook URLs. Credentials are encrypted on your server and never stored in browser storage."
    );
    titleWrap.append(h2, sub);

    const headMeta = el("div", "dc-badges");
    const countBadge = el(
      "span",
      "dc-tier",
      `${connectedTier1Count} / ${tier1Channels.length} direct channels connected`
    );
    countBadge.dataset.tier = "1";
    headMeta.appendChild(countBadge);
    head.append(titleWrap, headMeta);
    frag.appendChild(head);

    // Local-mode / permission notice
    if (!signedIn) {
      const notice = el("div", "dc-notice");
      notice.setAttribute("role", "status");
      const msg = el(
        "span",
        "",
        "Local mode: sign in to your OmniSocial server in Settings to save encrypted Direct Connect credentials and test connections."
      );
      const signInBtn = el("button", "ghost small", "Sign in in Settings");
      signInBtn.type = "button";
      signInBtn.addEventListener("click", () => hooks?.openSettings?.(true));
      notice.append(msg, signInBtn);
      frag.appendChild(notice);
    } else if (!canManage) {
      const notice = el("div", "dc-notice");
      notice.setAttribute("role", "status");
      notice.textContent = "View only. A workspace admin or owner can add, test, or disconnect Direct Connect channels.";
      frag.appendChild(notice);
    }

    // Tier filter chips
    const filters = [
      { id: "1", label: `Tier 1 · $0 Direct (${tier1Channels.length})` },
      { id: "all", label: `All channels (${catalog.length})` },
      { id: "2", label: `Tier 2 · OAuth (${tier2Channels.length})` },
      { id: "4", label: `Tier 4 · Manual (${tier4Channels.length})` },
    ];
    const controls = el("div", "chips dc-controls");
    controls.setAttribute("role", "group");
    controls.setAttribute("aria-label", "Filter channels by capability tier");
    for (const f of filters) {
      const chip = el("button", "chipbtn", f.label);
      chip.type = "button";
      chip.setAttribute("aria-pressed", String(activeTierFilter === f.id));
      chip.addEventListener("click", () => {
        activeTierFilter = f.id;
        renderDirectConnectPanel();
      });
      controls.appendChild(chip);
    }
    frag.appendChild(controls);

    // Filtered cards
    const activeCustomerId = getActiveCustomerFilter();
    const activeCustomerName = customerNameById(activeCustomerId);
    if (activeCustomerId) {
      const filterBanner = el("div", "dc-notice");
      filterBanner.setAttribute("role", "status");
      const msg = el(
        "span",
        "",
        `Client group filter active: ${activeCustomerName || activeCustomerId}. Showing matching direct connections.`
      );
      const clearBtn = el("button", "ghost small", "Clear client filter");
      clearBtn.type = "button";
      clearBtn.addEventListener("click", () => window.OmniAutomationsUI?.setActiveCustomerId?.(""));
      filterBanner.append(msg, clearBtn);
      frag.appendChild(filterBanner);
    }

    const visible = catalog.filter((ch) => {
      if (activeTierFilter === "1" && !ch.directSupported) return false;
      if (activeTierFilter === "2" && Number(ch.tier) !== 2) return false;
      if (activeTierFilter === "4" && Number(ch.tier) !== 4) return false;
      if (activeCustomerId && ch.directSupported) {
        const matching = getDirectListForSlug(ch.id).filter(
          (c) => String(c.customer_id || "") === activeCustomerId
        );
        return matching.length > 0;
      }
      return !activeCustomerId;
    });

    const grid = el("div", "dc-grid");
    if (!visible.length && activeCustomerId) {
      const emptyNote = el("p", "meta-text", "No direct channels are assigned to this client group yet.");
      grid.appendChild(emptyNote);
    } else {
      for (const ch of visible) {
        grid.appendChild(buildChannelCard(ch, { signedIn, canManage, activeCustomerId }));
      }
    }
    frag.appendChild(grid);

    panel.replaceChildren(frag);
  }

  function buildChannelCard(ch, { signedIn, canManage, activeCustomerId = "" }) {
    const card = el("article", "dc-card");
    card.dataset.channelId = ch.id;

    const allConns = ch.directSupported ? getDirectListForSlug(ch.id) : [];
    const conns = activeCustomerId
      ? allConns.filter((c) => String(c.customer_id || "") === activeCustomerId)
      : allConns;
    const connected = conns.length > 0;
    const customers = getCustomersList();

    const top = el("div", "dc-card-top");
    const title = el("h3", "dc-card-title", ch.label);
    const badges = el("div", "dc-badges");
    const tierPill = el("span", "dc-tier", tierLabelFor(ch.tier));
    tierPill.dataset.tier = String(ch.tier);
    badges.appendChild(tierPill);

    if (ch.directSupported) {
      const stateBadge = el(
        "span",
        "badge " + (connected ? "posted" : "draft"),
        connected ? "Connected" : signedIn ? "Not connected" : "Server needed"
      );
      badges.appendChild(stateBadge);
    }
    top.append(title, badges);
    card.appendChild(top);

    const desc = el("p", "dc-card-desc", ch.description || "");
    card.appendChild(desc);

    if (ch.directSupported && conns.length) {
      const list = el("div", "dc-conn-list");
      for (const conn of conns) {
        const isDisabled = Boolean(conn.disabled);
        const row = el("div", "dc-conn-row" + (isDisabled ? " is-disabled" : ""));
        row.dataset.connectionId = String(conn.id || "");
        const meta = el("div", "dc-conn-meta");
        const nameWrap = el("div", "dc-conn-namewrap");
        const primaryName = conn.custom_name ? String(conn.custom_name).trim() : (conn.handle || ch.label);
        const handleSpan = el("span", "dc-conn-handle", primaryName);
        nameWrap.appendChild(handleSpan);
        if (conn.custom_name && conn.handle && conn.custom_name !== conn.handle) {
          nameWrap.appendChild(el("span", "meta-text", `(${conn.handle})`));
        }
        if (isDisabled) {
          const disBadge = el("span", "badge draft dc-disabled-badge", "Disabled");
          nameWrap.appendChild(disBadge);
        }
        const assignedClientName = customerNameById(conn.customer_id);
        if (assignedClientName) {
          const clientBadge = el("span", "dc-client-pill", assignedClientName);
          nameWrap.appendChild(clientBadge);
        }
        const dateSpan = el(
          "span",
          "meta-text",
          conn.connected_at ? "Connected " + String(conn.connected_at).slice(0, 10) : "Direct encrypted"
        );
        meta.append(nameWrap, dateSpan);
        row.appendChild(meta);

        const statusLine = el("p", "dc-status-msg");
        statusLine.setAttribute("role", "status");
        statusLine.setAttribute("aria-live", "polite");
        const existingFb = testFeedbackById.get(conn.id);
        if (existingFb) {
          statusLine.textContent = existingFb.text;
          statusLine.dataset.state = existingFb.state;
        }

        if (canManage && signedIn) {
          const rowActs = el("div", "dc-actions");
          const testBtn = el("button", "ghost small", "Test connection");
          testBtn.type = "button";
          testBtn.addEventListener("click", () => void testDirectConnection(conn, statusLine, testBtn));

          const renameBtn = el("button", "ghost small", "Rename");
          renameBtn.type = "button";
          renameBtn.setAttribute("aria-expanded", "false");

          const toggleBtn = el("button", "ghost small", isDisabled ? "Enable" : "Disable");
          toggleBtn.type = "button";
          toggleBtn.setAttribute("aria-pressed", String(isDisabled));
          toggleBtn.addEventListener("click", async () => {
            toggleBtn.disabled = true;
            await updateDirectConnection(conn, { disabled: !isDisabled }, statusLine);
            if (toggleBtn.isConnected) toggleBtn.disabled = false;
          });

          const editBtn = el("button", "ghost small", "Update credentials");
          editBtn.type = "button";
          editBtn.addEventListener("click", () => openDirectDialog(ch.id, conn.handle, editBtn));

          const delBtn = el("button", "ghost small danger-text", "Disconnect");
          delBtn.type = "button";
          delBtn.addEventListener("click", () => void disconnectDirectConnection(conn, delBtn));

          rowActs.append(testBtn, renameBtn, toggleBtn, editBtn, delBtn);
          row.appendChild(rowActs);

          // Inline Rename Form (PZ-040)
          const renameForm = el("form", "dc-lifecycle-rename");
          renameForm.hidden = true;
          renameForm.noValidate = true;
          const renameInput = el("input");
          renameInput.type = "text";
          renameInput.maxLength = 120;
          renameInput.autocomplete = "off";
          renameInput.placeholder = conn.handle || ch.label;
          renameInput.value = conn.custom_name || "";
          renameInput.setAttribute("aria-label", `Custom name for ${conn.handle || ch.label}`);
          const renameSave = el("button", "btn small", "Save name");
          renameSave.type = "submit";
          const renameCancel = el("button", "ghost small", "Cancel");
          renameCancel.type = "button";
          renameCancel.addEventListener("click", () => {
            renameForm.hidden = true;
            renameBtn.setAttribute("aria-expanded", "false");
            renameBtn.focus();
          });
          renameForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const nextName = renameInput.value.trim();
            if (CONTROL_CHARS_RE.test(nextName)) {
              statusLine.textContent = "Remove control characters from the channel name.";
              statusLine.dataset.state = "err";
              return;
            }
            renameSave.disabled = true;
            await updateDirectConnection(conn, { custom_name: nextName || null }, statusLine);
            if (renameSave.isConnected) renameSave.disabled = false;
          });
          renameBtn.addEventListener("click", () => {
            const nextOpen = renameForm.hidden;
            renameForm.hidden = !nextOpen;
            renameBtn.setAttribute("aria-expanded", String(nextOpen));
            if (nextOpen) {
              renameInput.value = conn.custom_name || "";
              renameInput.focus();
            }
          });
          renameForm.append(renameInput, renameSave, renameCancel);
          row.appendChild(renameForm);

          // Client Group Assignment Dropdown (PZ-040 + PZ-110)
          const clientRow = el("div", "dc-lifecycle-client");
          const clientLabel = el("label", "meta-text", "Client group");
          const selectId = `dc-client-${conn.id}`;
          clientLabel.htmlFor = selectId;
          const clientSelect = el("select");
          clientSelect.id = selectId;
          clientSelect.setAttribute("aria-label", `Assign client group to ${conn.handle || ch.label}`);
          const noneOpt = document.createElement("option");
          noneOpt.value = "";
          noneOpt.textContent = "No client group";
          clientSelect.appendChild(noneOpt);
          for (const cust of customers) {
            const opt = document.createElement("option");
            opt.value = String(cust.id);
            opt.textContent = String(cust.name || cust.id);
            clientSelect.appendChild(opt);
          }
          if (conn.customer_id && !customers.some((c) => String(c.id) === String(conn.customer_id))) {
            const staleOpt = document.createElement("option");
            staleOpt.value = String(conn.customer_id);
            staleOpt.textContent = `Client #${conn.customer_id}`;
            clientSelect.appendChild(staleOpt);
          }
          clientSelect.value = conn.customer_id ? String(conn.customer_id) : "";
          clientSelect.addEventListener("change", async () => {
            clientSelect.disabled = true;
            await updateDirectConnection(conn, { customer_id: clientSelect.value || null }, statusLine);
            if (clientSelect.isConnected) clientSelect.disabled = false;
          });
          clientRow.append(clientLabel, clientSelect);
          row.appendChild(clientRow);
        }
        row.appendChild(statusLine);
        list.appendChild(row);
      }
      card.appendChild(list);
    }

    const footerActs = el("div", "dc-actions");
    if (ch.directSupported) {
      const connectBtn = el(
        "button",
        connected ? "ghost small" : "btn small",
        connected ? "Add another account" : "Connect direct"
      );
      connectBtn.type = "button";
      connectBtn.disabled = signedIn && !canManage;
      connectBtn.addEventListener("click", () => openDirectDialog(ch.id, "", connectBtn));
      footerActs.appendChild(connectBtn);
    } else if (Number(ch.tier) === 2) {
      const infoBtn = el("button", "ghost small", "Manage via Connections");
      infoBtn.type = "button";
      infoBtn.disabled = signedIn && !canManage;
      infoBtn.addEventListener("click", () => {
        if (hooks?.connectStandardPlatform) hooks.connectStandardPlatform(ch.label, "", infoBtn);
      });
      footerActs.appendChild(infoBtn);
    } else {
      const note = el("span", "meta-text", "Manual copy-paste publishing");
      footerActs.appendChild(note);
    }

    card.appendChild(footerActs);
    return card;
  }

  // ---------- Direct Connect Accessible Dialog ----------

  function closeDirectDialog() {
    if (!activeDialog) return;
    const dlg = activeDialog;
    // Always wipe any typed credentials from DOM inputs immediately on close.
    dlg.querySelectorAll("input").forEach((inp) => {
      if (inp.type === "checkbox") inp.checked = false;
      else inp.value = "";
    });
    if (dlg.open) dlg.close();
    dlg.remove();
    activeDialog = null;
    if (activeDialogOpener && typeof activeDialogOpener.focus === "function" && activeDialogOpener.isConnected) {
      activeDialogOpener.focus();
    }
    activeDialogOpener = null;
  }

  function validateHttpsUrlField(raw, label) {
    const value = String(raw || "").trim();
    if (!value) return { ok: false, error: `${label} is required.` };
    if (CONTROL_CHARS_RE.test(value) || /\s/.test(value)) {
      return { ok: false, error: `${label} contains spaces or invalid characters.` };
    }
    let parsed;
    try {
      parsed = new URL(value);
    } catch {
      return { ok: false, error: `${label} must be a valid https:// URL.` };
    }
    if (parsed.protocol !== "https:") {
      return { ok: false, error: `${label} must use https://.` };
    }
    if (parsed.username || parsed.password || parsed.port) {
      return { ok: false, error: `${label} must not embed credentials or custom ports.` };
    }
    return { ok: true, value: parsed.href };
  }

  function openDirectDialog(channelOrName, presetHandle = "", opener = null) {
    closeDirectDialog();
    const channel = findChannel(channelOrName);
    const tier1 = catalog.filter((c) => c.directSupported);
    const initial = channel && channel.directSupported ? channel : tier1[0];
    if (!initial) return;

    activeDialogOpener = opener || document.activeElement;
    const dlg = el("dialog", "ask dc-dialog");
    dlg.id = "direct-connect-dialog";
    dlg.setAttribute("aria-labelledby", "dc-dlg-title");
    dlg.setAttribute("aria-describedby", "dc-dlg-desc");
    activeDialog = dlg;

    const pad = el("div", "ask-pad");
    const form = el("form");
    form.noValidate = true;

    const title = el("h2", "sheet-title", `Direct Connect — ${initial.label}`);
    title.id = "dc-dlg-title";
    const desc = el("p", "sub", initial.description || "Credentials are encrypted server-side and never saved in browser storage.");
    desc.id = "dc-dlg-desc";

    const grid = el("div", "dc-form-grid");

    // Platform selector
    const platWrap = el("div", "field");
    const platLabel = el("label", "flabel", "Channel");
    platLabel.htmlFor = "dc-dlg-platform";
    const platSelect = el("select");
    platSelect.id = "dc-dlg-platform";
    for (const item of tier1) {
      const opt = document.createElement("option");
      opt.value = item.id;
      opt.textContent = item.label;
      platSelect.appendChild(opt);
    }
    platSelect.value = initial.id;
    platWrap.append(platLabel, platSelect);

    // Handle input
    const handleWrap = el("div", "field");
    const handleLabel = el("label", "flabel", "Account handle or label");
    handleLabel.htmlFor = "dc-dlg-handle";
    const handleInput = el("input");
    handleInput.id = "dc-dlg-handle";
    handleInput.type = "text";
    handleInput.required = true;
    handleInput.autocomplete = "off";
    handleInput.autocapitalize = "off";
    handleInput.spellcheck = false;
    handleInput.maxLength = 120;
    handleInput.value = String(presetHandle || "").trim();
    handleInput.placeholder = initial.handlePlaceholder || "@account";
    const handleHint = el("p", "hintline", "Used to match this account in Compose and Queue. Avoid ?, #, or /.");
    handleHint.id = "dc-dlg-handle-hint";
    handleInput.setAttribute("aria-describedby", handleHint.id);
    handleWrap.append(handleLabel, handleInput, handleHint);

    // Dynamic credential fields mount
    const fieldsHost = el("div", "dc-form-grid");

    // Error / status feedback
    const errEl = el("p", "field-error");
    errEl.id = "dc-dlg-error";
    errEl.setAttribute("role", "alert");

    const statusEl = el("p", "dc-status-msg");
    statusEl.setAttribute("role", "status");
    statusEl.setAttribute("aria-live", "polite");

    // Actions
    const actions = el("div", "ask-actions");
    const cancelBtn = el("button", "ghost", "Cancel");
    cancelBtn.type = "button";
    cancelBtn.addEventListener("click", closeDirectDialog);

    const submitBtn = el("button", "btn", isSignedIn() ? "Save & connect" : "Sign in to connect");
    submitBtn.type = "submit";
    if (!isSignedIn()) {
      submitBtn.disabled = true;
    }
    actions.append(cancelBtn, submitBtn);

    let currentChannel = initial;
    let fieldControls = new Map();

    function paintChannelFields(ch) {
      currentChannel = ch;
      title.textContent = `Direct Connect — ${ch.label}`;
      desc.textContent = ch.description || "Credentials are encrypted server-side and never saved in browser storage.";
      handleInput.placeholder = ch.handlePlaceholder || "@account";
      errEl.textContent = "";
      statusEl.textContent = !isSignedIn()
        ? "Sign in to your OmniSocial server in Settings before saving encrypted credentials."
        : "";
      fieldControls = new Map();

      const frag = document.createDocumentFragment();
      for (const field of ch.directFields || []) {
        const fid = "dc-f-" + field.key;
        const wrap = el("div", "field");
        const isCheckbox = field.type === "boolean" || field.type === "checkbox";
        const isIntList = field.type === "int_list" || field.valueType === "int_array";
        const defVal = field.defaultValue !== undefined ? field.defaultValue : field.default;

        if (isCheckbox) {
          const chkLabel = el("label", "dc-check");
          const inp = el("input");
          inp.type = "checkbox";
          inp.id = fid;
          inp.checked = Boolean(defVal);
          chkLabel.append(inp, el("span", "", field.label));
          wrap.appendChild(chkLabel);
          fieldControls.set(field.key, { field, input: inp, isCheckbox, isIntList });
        } else {
          const lbl = el("label", "flabel", field.label + (field.required ? "" : " (optional)"));
          lbl.htmlFor = fid;
          wrap.appendChild(lbl);

          let input;
          if (field.type === "select" && Array.isArray(field.options)) {
            input = el("select");
            input.id = fid;
            for (const optVal of field.options) {
              const opt = document.createElement("option");
              opt.value = String(optVal);
              opt.textContent = String(optVal);
              input.appendChild(opt);
            }
            if (defVal !== undefined) input.value = String(defVal);
            wrap.appendChild(input);
          } else {
            input = el("input");
            input.id = fid;
            const isSecret = Boolean(field.secret || field.type === "password");
            input.type = isSecret ? "password" : field.type === "url" ? "url" : field.type === "number" ? "number" : "text";
            if (field.type === "url") input.inputMode = "url";
            if (field.type === "number" || isIntList) input.inputMode = "numeric";
            if (field.min !== undefined) input.min = String(field.min);
            if (field.max !== undefined) input.max = String(field.max);
            input.required = Boolean(field.required);
            input.autocomplete = isSecret ? "new-password" : "off";
            input.autocapitalize = "off";
            input.spellcheck = false;
            if (field.placeholder) input.placeholder = field.placeholder;

            if (isSecret) {
              const row = el("div", "dc-secret-row");
              const toggleBtn = el("button", "ghost small", "Show");
              toggleBtn.type = "button";
              toggleBtn.setAttribute("aria-pressed", "false");
              toggleBtn.setAttribute("aria-label", `Show ${field.label}`);
              toggleBtn.addEventListener("click", () => {
                const reveal = input.type === "password";
                input.type = reveal ? "text" : "password";
                toggleBtn.textContent = reveal ? "Hide" : "Show";
                toggleBtn.setAttribute("aria-pressed", String(reveal));
                toggleBtn.setAttribute("aria-label", `${reveal ? "Hide" : "Show"} ${field.label}`);
              });
              row.append(input, toggleBtn);
              wrap.appendChild(row);
            } else {
              wrap.appendChild(input);
            }
          }

          if (field.hint) {
            const hint = el("p", "hintline", field.hint);
            hint.id = fid + "-hint";
            input.setAttribute("aria-describedby", hint.id);
            wrap.appendChild(hint);
          }
          fieldControls.set(field.key, { field, input, isCheckbox, isIntList });
        }
        frag.appendChild(wrap);
      }
      fieldsHost.replaceChildren(frag);
    }

    platSelect.addEventListener("change", () => {
      const next = findChannel(platSelect.value);
      if (next && next.directSupported) paintChannelFields(next);
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      errEl.textContent = "";
      statusEl.textContent = "";

      if (!isSignedIn() || !hooks?.beFetch) {
        errEl.textContent = "Sign in to your OmniSocial server in Settings to save direct credentials.";
        return;
      }
      if (!canManageConnections()) {
        errEl.textContent = "Only a workspace admin or owner can connect channels.";
        return;
      }

      const handle = handleInput.value.trim();
      if (!handle || handle.length > 120 || CONTROL_CHARS_RE.test(handle) || /[?#\/]/.test(handle)) {
        errEl.textContent = "Enter a valid account handle or label without ?, #, or /.";
        handleInput.focus();
        return;
      }

      const config = {};
      for (const [key, { field, input, isCheckbox, isIntList }] of fieldControls.entries()) {
        if (isCheckbox) {
          config[key] = Boolean(input.checked);
          continue;
        }
        const rawVal = String(input.value || "").trim();
        if (!rawVal) {
          if (field.required) {
            errEl.textContent = `${field.label} is required.`;
            input.focus();
            return;
          }
          continue;
        }
        if (field.type === "url") {
          const check = validateHttpsUrlField(rawVal, field.label);
          if (!check.ok) {
            errEl.textContent = check.error;
            input.focus();
            return;
          }
          config[key] = check.value;
        } else if (field.type === "number") {
          if (!/^\d+$/.test(rawVal) || Number(rawVal) < 1) {
            errEl.textContent = `${field.label} must be a positive whole number.`;
            input.focus();
            return;
          }
          config[key] = Number(rawVal);
        } else if (isIntList) {
          const parts = rawVal.split(",").map((s) => s.trim()).filter(Boolean);
          if (!parts.length || !parts.every((s) => /^\d+$/.test(s) && Number(s) > 0)) {
            errEl.textContent = `${field.label} must be comma-separated positive integers (e.g. 1, 2).`;
            input.focus();
            return;
          }
          config[key] = [...new Set(parts.map(Number))];
        } else if (field.valueType === "wss_csv" || field.key === "relays") {
          const relays = rawVal.split(",").map((s) => s.trim()).filter(Boolean);
          const badRelay = relays.find((r) => {
            if (CONTROL_CHARS_RE.test(r) || /\s/.test(r)) return true;
            try {
              const u = new URL(r);
              return u.protocol !== "wss:" || Boolean(u.username || u.password);
            } catch {
              return true;
            }
          });
          if (!relays.length || badRelay) {
            errEl.textContent = `${field.label} must be comma-separated wss:// relay URLs (e.g. wss://relay.damus.io).`;
            input.focus();
            return;
          }
          config[key] = relays.join(", ");
        } else {
          config[key] = rawVal;
        }
      }

      const wsId = activeWorkspaceId();
      const payload = {
        platform: currentChannel.id,
        handle,
        config,
        ...(wsId ? { workspace_id: wsId } : {}),
      };

      submitBtn.disabled = true;
      statusEl.textContent = "Encrypting and saving connection...";
      statusEl.dataset.state = "busy";
      try {
        await hooks.beFetch("/api/connections/direct", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        const savedLabel = currentChannel.label;
        closeDirectDialog();
        hooks.toast?.(`${savedLabel} (${handle}) connected directly ($0 API).`);
        await loadDirectConnections();
        await hooks.reloadConnections?.();
      } catch (err) {
        errEl.textContent = err?.message || "Could not save direct connection.";
        statusEl.textContent = "";
      } finally {
        if (submitBtn.isConnected) submitBtn.disabled = !isSignedIn();
      }
    });

    dlg.addEventListener("cancel", (e) => {
      e.preventDefault();
      closeDirectDialog();
    });

    paintChannelFields(initial);
    grid.append(platWrap, handleWrap, fieldsHost);
    form.append(title, desc, grid, errEl, statusEl, actions);
    pad.appendChild(form);
    dlg.appendChild(pad);
    document.body.appendChild(dlg);
    dlg.showModal();
    if (!handleInput.value) handleInput.focus();
    else {
      const firstField = fieldsHost.querySelector("input, select");
      firstField?.focus();
    }
  }

  // ---------- Dynamic platform_meta Composer Panel ----------

  function sanitizePlatformMeta(raw) {
    let obj = raw;
    if (typeof obj === "string") {
      try {
        obj = JSON.parse(obj);
      } catch {
        return {};
      }
    }
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return {};
    const out = {};
    for (const [k, v] of Object.entries(obj)) {
      if (!k || k === "__proto__" || k === "constructor" || k === "prototype") continue;
      if (k.length > 64 || CONTROL_CHARS_RE.test(k)) continue;
      if (v === undefined || v === null || v === "") continue;
      if (typeof v === "boolean") {
        out[k] = v;
      } else if (typeof v === "number" && Number.isFinite(v)) {
        out[k] = v;
      } else if (typeof v === "string") {
        const clean = v.replace(CONTROL_CHARS_G_RE, "").trim();
        if (clean) out[k] = clean.slice(0, 4000);
      } else if (Array.isArray(v)) {
        const arr = v
          .slice(0, 50)
          .map((item) => {
            if (typeof item === "number" && Number.isFinite(item)) return item;
            if (typeof item === "string") return item.replace(CONTROL_CHARS_G_RE, "").trim().slice(0, 128);
            if (item && typeof item === "object" && typeof item.slug === "string") {
              return item.slug.replace(CONTROL_CHARS_G_RE, "").trim().slice(0, 64);
            }
            return null;
          })
          .filter((item) => item !== null && item !== "");
        if (arr.length) out[k] = arr;
      }
    }
    try {
      if (JSON.stringify(out).length > 16384) return {};
    } catch {
      return {};
    }
    return out;
  }

  function ensureMetaPanel() {
    let panel = document.getElementById("platform-meta-panel");
    if (panel) return panel;
    const anchor = document.getElementById("caption-options");
    if (!anchor) return null;
    panel = el("details", "composer-tools dc-meta-panel");
    panel.id = "platform-meta-panel";
    panel.hidden = true;
    const summary = el("summary", "", "Channel publishing options");
    summary.id = "platform-meta-summary";
    const body = el("div", "dc-meta-grid");
    body.id = "platform-meta-fields";
    panel.append(summary, body);
    anchor.after(panel);
    return panel;
  }

  function updateMetaSummary(ch, fields) {
    const summary = document.getElementById("platform-meta-summary");
    if (!summary || !ch) return;
    const activeCount = fields.filter((f) => {
      const val = metaState[f.key];
      if (typeof val === "boolean") return val;
      if (Array.isArray(val)) return val.length > 0;
      return val !== undefined && val !== null && String(val).trim() !== "";
    }).length;
    const TITLE_DIRECT_SLUGS = new Set(["wordpress", "devto", "hashnode", "listmonk", "lemmy"]);
    const needsMeta = TITLE_DIRECT_SLUGS.has(ch.id);
    summary.textContent = activeCount > 0
      ? `${ch.label} options (${activeCount} set)`
      : needsMeta
        ? `${ch.label} options (title / subject needed for direct publish)`
        : `${ch.label} options`;
  }

  function writeMetaControlValue(field, rawValue) {
    if (field.type === "boolean") {
      if (rawValue) metaState[field.key] = true;
      else delete metaState[field.key];
      return;
    }
    const str = String(rawValue || "").trim();
    if (!str) {
      delete metaState[field.key];
      return;
    }
    if (field.type === "number") {
      if (/^\d+$/.test(str) && Number(str) > 0) metaState[field.key] = Number(str);
      else delete metaState[field.key];
    } else if (field.type === "int_list") {
      const nums = str
        .split(",")
        .map((s) => s.trim())
        .filter((s) => /^\d+$/.test(s) && Number(s) > 0)
        .map(Number);
      if (nums.length) metaState[field.key] = [...new Set(nums)];
      else delete metaState[field.key];
    } else if (field.type === "string_list") {
      const tags = str
        .split(",")
        .map((s) => s.trim().replace(/^#+/, ""))
        .filter(Boolean)
        .slice(0, 20);
      if (tags.length) metaState[field.key] = [...new Set(tags)];
      else delete metaState[field.key];
    } else {
      metaState[field.key] = str;
    }
  }

  function formatMetaValueForInput(field, value) {
    if (value === undefined || value === null) return "";
    if (Array.isArray(value)) {
      return value
        .map((item) => (item && typeof item === "object" ? item.slug || item.name || "" : String(item)))
        .filter(Boolean)
        .join(", ");
    }
    return String(value);
  }

  function syncComposerMeta(platformName, { openIfPopulated = false } = {}) {
    const panel = ensureMetaPanel();
    if (!panel) return;
    const body = document.getElementById("platform-meta-fields");
    const ch = findChannel(platformName || document.getElementById("p-platform")?.value || "");
    const fields = ch ? normalizeSchemaFields(ch.platformMetaSchema) : [];

    if (!ch || !fields.length) {
      panel.hidden = true;
      panel.open = false;
      metaPlatformSlug = ch ? ch.id : "";
      if (body) body.replaceChildren();
      return;
    }

    if (metaPlatformSlug && metaPlatformSlug !== ch.id && !openIfPopulated) {
      // Drop stale metadata keys that don't belong to the newly chosen channel.
      const allowedKeys = new Set(fields.map((f) => f.key));
      for (const k of Object.keys(metaState)) {
        if (!allowedKeys.has(k)) delete metaState[k];
      }
    }
    metaPlatformSlug = ch.id;
    panel.hidden = false;

    const frag = document.createDocumentFragment();
    const intro = el("p", "hintline", `Saved in post.platform_meta for ${ch.label}.`);
    frag.appendChild(intro);

    for (const field of fields) {
      const fid = `p-meta-${ch.id}-${field.key}`;
      const wrap = el("div", "field");

      if (field.type === "boolean") {
        const lbl = el("label", "dc-check");
        const inp = el("input");
        inp.type = "checkbox";
        inp.id = fid;
        inp.dataset.metaKey = field.key;
        inp.checked = Boolean(metaState[field.key]);
        inp.addEventListener("change", () => {
          writeMetaControlValue(field, inp.checked);
          updateMetaSummary(ch, fields);
          hooks?.saveComposerDraft?.();
          hooks?.renderPreview?.();
        });
        lbl.append(inp, el("span", "", field.label));
        wrap.appendChild(lbl);
      } else {
        const lbl = el("label", "flabel", field.label + (field.required ? " *" : ""));
        lbl.htmlFor = fid;
        wrap.appendChild(lbl);

        let inp;
        if (field.type === "select" && Array.isArray(field.options)) {
          inp = el("select");
          inp.id = fid;
          inp.dataset.metaKey = field.key;
          if (!field.options.includes("")) {
            const blankOpt = document.createElement("option");
            blankOpt.value = "";
            blankOpt.textContent = "Default";
            inp.appendChild(blankOpt);
          }
          for (const optVal of field.options) {
            const opt = document.createElement("option");
            opt.value = String(optVal);
            opt.textContent = optVal === "" ? "Default" : String(optVal);
            inp.appendChild(opt);
          }
          const cur = metaState[field.key];
          inp.value = cur !== undefined && field.options.includes(cur) ? String(cur) : "";
        } else if (field.type === "textarea") {
          inp = el("textarea");
          inp.id = fid;
          inp.rows = 2;
          inp.dataset.metaKey = field.key;
          inp.value = formatMetaValueForInput(field, metaState[field.key]);
        } else {
          inp = el("input");
          inp.id = fid;
          inp.dataset.metaKey = field.key;
          inp.type = field.type === "url" ? "url" : field.type === "number" ? "number" : "text";
          if (field.type === "url") inp.inputMode = "url";
          if (field.type === "number" || field.type === "int_list") inp.inputMode = "numeric";
          if (field.min !== undefined) inp.min = String(field.min);
          if (field.max !== undefined) inp.max = String(field.max);
          if (field.maxLength) inp.maxLength = field.maxLength;
          inp.autocomplete = "off";
          if (field.type === "url") inp.spellcheck = false;
          inp.value = formatMetaValueForInput(field, metaState[field.key]);
        }
        if (field.placeholder && inp.tagName !== "SELECT") inp.placeholder = field.placeholder;
        const evName = inp.tagName === "SELECT" ? "change" : "input";
        inp.addEventListener(evName, () => {
          writeMetaControlValue(field, inp.value);
          updateMetaSummary(ch, fields);
          hooks?.saveComposerDraft?.();
          hooks?.renderPreview?.();
        });
        wrap.appendChild(inp);

        if (field.hint) {
          const hint = el("p", "hintline", field.hint);
          hint.id = fid + "-hint";
          inp.setAttribute("aria-describedby", hint.id);
          wrap.appendChild(hint);
        }
      }
      frag.appendChild(wrap);
    }

    body.replaceChildren(frag);
    updateMetaSummary(ch, fields);
    const hasPopulated = Object.keys(metaState).length > 0;
    const autoOpenDirect = ["wordpress", "devto", "hashnode", "listmonk", "lemmy"].includes(ch.id);
    if ((openIfPopulated && hasPopulated) || autoOpenDirect) {
      panel.open = true;
    }
  }

  function getPlatformMeta() {
    const ch = findChannel(document.getElementById("p-platform")?.value || "");
    if (!ch) return {};
    const fields = normalizeSchemaFields(ch.platformMetaSchema);
    if (!fields.length) return {};
    const allowed = new Set(fields.map((f) => f.key));
    const filtered = {};
    for (const [k, v] of Object.entries(metaState)) {
      if (allowed.has(k)) filtered[k] = v;
    }
    return sanitizePlatformMeta(filtered);
  }

  function setPlatformMeta(meta, platformName) {
    metaState = sanitizePlatformMeta(meta);
    const plat = platformName || document.getElementById("p-platform")?.value || "";
    metaPlatformSlug = resolveSlug(plat);
    syncComposerMeta(plat, { openIfPopulated: Object.keys(metaState).length > 0 });
  }

  function resetPlatformMeta() {
    metaState = {};
    syncComposerMeta(document.getElementById("p-platform")?.value || "");
  }

  // ---------- Initialization & Public API ----------

  function onConnectRendered() {
    renderAccountsConnectionStrip();
    renderDirectConnectPanel();
    if (isSignedIn()) {
      void loadCatalog();
    }
  }

  function onConnectionsLoaded() {
    if (isSignedIn()) {
      void loadCatalog();
      void loadDirectConnections();
    } else {
      directConnections = [];
      testFeedbackById.clear();
      renderDirectConnectPanel();
    }
    renderAccountsConnectionStrip();
  }

  function init(ctx) {
    if (ctx && typeof ctx === "object") hooks = ctx;
    loadParityModules(PARITY_MODULES);
    initTimeZones();
    mountAccountsShortcut();
    ensureDirectConnectPanel();
    ensureMetaPanel();
    renderDirectConnectPanel();
    syncComposerMeta(document.getElementById("p-platform")?.value || "");

    if (!initialized) {
      initialized = true;
      const platSel = document.getElementById("p-platform");
      if (platSel) {
        platSel.addEventListener("change", () => syncComposerMeta(platSel.value));
        platSel.addEventListener("destinationchange", () => syncComposerMeta(platSel.value));
      }
      const connectSection = document.getElementById("s-connect");
      if (connectSection && typeof MutationObserver === "function") {
        new MutationObserver(() => {
          if (connectSection.classList.contains("active")) {
            renderDirectConnectPanel();
            void loadCatalog();
          }
        }).observe(connectSection, { attributes: true, attributeFilter: ["class", "data-account-scope"] });
      }
      if (typeof window !== "undefined") {
        window.addEventListener("omni:customers-changed", () => renderDirectConnectPanel());
        window.addEventListener("omni:customer-filter-changed", () => renderDirectConnectPanel());
      }
    }

    if (safeServerBaseUrl()) void loadCatalog();
    if (isSignedIn()) void loadDirectConnections();
  }

  window.OmniChannelConnect = Object.freeze({
    init,
    loadParityModules,
    loadCatalog,
    getCatalog: () => catalog.map(cloneCatalogEntry),
    findChannel,
    resolveSlug,
    isDirectSupported: (nameOrSlug) => Boolean(findChannel(nameOrSlug)?.directSupported),
    openDirectDialog,
    closeDirectDialog,
    loadDirectConnections,
    getDirectConnections: () => directConnections.map((c) => ({ ...c })),
    updateDirectConnection,
    refreshDirectPanel: renderDirectConnectPanel,
    onConnectRendered,
    onConnectionsLoaded,
    syncComposerMeta,
    getPlatformMeta,
    setPlatformMeta,
    resetPlatformMeta,
    sanitizePlatformMeta,
    normalizeSchemaFields,
    initTimeZones,
    ensureTimeZoneOption,
    isValidTimeZone,
    normalizeTimeZone,
    normalizeCreationMethod,
    renderCreationMethodBadge,
    createCreationMethodBadgeNode,
  });

  // Boot same-origin Phase 1+ modules early (zero bytes added to index.html) and fallback init.
  if (typeof document !== "undefined") {
    loadParityModules(PARITY_MODULES);
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => {
        loadParityModules(PARITY_MODULES);
        if (!initialized) init();
      }, { once: true });
    }
  }
})();
