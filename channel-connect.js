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
    { id: "x", label: "X (Twitter)", tier: 4, authMode: "manual", editorMode: "plain", maxChars: 280, directSupported: false, description: "X retired its ongoing $0 API tier. Publish manually or via BYO OAuth2 credentials." },
    { id: "medium", label: "Medium", tier: 4, authMode: "manual", editorMode: "markdown", maxChars: 70000, directSupported: false, description: "Medium discontinued new self-serve Integration Tokens. Draft here and publish manually or import Markdown." },
    {
      id: "instagram-standalone",
      label: "Instagram Standalone",
      tier: 2,
      authMode: "oauth2",
      editorMode: "standard",
      maxChars: 2200,
      directSupported: false,
      description: "Direct Instagram Login OAuth2 (graph.instagram.com) without requiring a linked Facebook Page.",
      platformMetaSchema: {
        type: "object",
        properties: {
          is_trial_reel: { type: "boolean", title: "Publish as Trial Reel" },
          made_with_ai: { type: "boolean", title: "Disclose Made with AI" },
          alt_text: { type: "string", title: "Media alt text", maxLength: 1000, placeholder: "Describe the image" },
        },
      },
    },
    {
      id: "tiktok-business",
      label: "TikTok Business",
      tier: 2,
      authMode: "oauth2",
      editorMode: "plain",
      maxChars: 2200,
      directSupported: false,
      description: "TikTok Business API v1.3 with music search, audio mix, photo carousels, and POI location tagging.",
      platformMetaSchema: {
        type: "object",
        properties: {
          privacy_level: { type: "string", enum: ["PUBLIC_TO_EVERYONE", "MUTUAL_FOLLOW_FRIENDS", "SELF_ONLY"], title: "Privacy level" },
          disable_comment: { type: "boolean", title: "Disable comments" },
          disable_duet: { type: "boolean", title: "Disable duet" },
          disable_stitch: { type: "boolean", title: "Disable stitch" },
        },
      },
    },
    {
      id: "farcaster",
      label: "Farcaster",
      tier: 2,
      authMode: "web3_signer",
      editorMode: "plain",
      maxChars: 800,
      directSupported: false,
      description: "Decentralized Farcaster casts and multi-channel publishing via Neynar managed signer.",
      platformMetaSchema: {
        type: "object",
        properties: {
          channels: { type: "array", items: { type: "string" }, title: "Target channels (comma-separated)", placeholder: "founders, dev" },
        },
      },
    },
    {
      id: "dribbble",
      label: "Dribbble",
      tier: 2,
      authMode: "oauth2",
      editorMode: "standard",
      maxChars: 40000,
      directSupported: false,
      description: "Publish design shots (400×300 or 800×600 image required) via Dribbble OAuth2.",
      platformMetaSchema: {
        type: "object",
        properties: {
          title: { type: "string", title: "Shot title", maxLength: 160, placeholder: "Design system cards" },
          tags: { type: "array", items: { type: "string" }, title: "Tags (up to 12, comma-separated)", placeholder: "ui, design, web" },
        },
      },
    },
    {
      id: "twitch",
      label: "Twitch",
      tier: 2,
      authMode: "oauth2",
      editorMode: "plain",
      maxChars: 500,
      directSupported: false,
      description: "Live chat messages and colored channel announcements via Twitch Helix OAuth2.",
      platformMetaSchema: {
        type: "object",
        properties: {
          announcement: { type: "boolean", title: "Send as colored announcement" },
          color: { type: "string", enum: ["primary", "blue", "green", "orange", "purple"], title: "Announcement color" },
        },
      },
    },
    {
      id: "kick",
      label: "Kick",
      tier: 2,
      authMode: "oauth2",
      editorMode: "plain",
      maxChars: 500,
      directSupported: false,
      description: "Live-stream chat messages and follow-ups via Kick OAuth2 PKCE.",
    },
    {
      id: "whop",
      label: "Whop",
      tier: 2,
      authMode: "oauth2",
      editorMode: "markdown",
      maxChars: 50000,
      directSupported: false,
      description: "Publish Markdown forum posts and threaded replies to Whop communities via OAuth2.",
      platformMetaSchema: {
        type: "object",
        properties: {
          title: { type: "string", title: "Forum post title (optional)", maxLength: 200, placeholder: "Weekly community update" },
          experience_id: { type: "string", title: "Whop experience ID", maxLength: 120, placeholder: "exp_..." },
        },
      },
    },
    {
      id: "vk",
      label: "VK",
      tier: 2,
      authMode: "oauth2",
      editorMode: "plain",
      maxChars: 2048,
      directSupported: false,
      description: "Publish wall posts, photos, and comment threads via VK ID OAuth2 PKCE.",
      platformMetaSchema: {
        type: "object",
        properties: {
          owner_id: { type: "string", title: "Group or owner ID (optional)", maxLength: 64, placeholder: "-12345678" },
        },
      },
    },
    {
      id: "mewe",
      label: "MeWe",
      tier: 2,
      authMode: "oauth2",
      editorMode: "plain",
      maxChars: 63206,
      directSupported: false,
      description: "Publish timeline and group updates with photos via MeWe OAuth2.",
      platformMetaSchema: {
        type: "object",
        properties: {
          target: { type: "string", enum: ["timeline", "group"], title: "Destination" },
          group_id: { type: "string", title: "MeWe group ID (when target is group)", maxLength: 120 },
        },
      },
    },
    {
      id: "moltbook",
      label: "Moltbook",
      tier: 2,
      authMode: "agent_claim",
      editorMode: "plain",
      maxChars: 300,
      directSupported: false,
      description: "Agent-native submolt posts and comment threads via Moltbook human-claim flow.",
      platformMetaSchema: {
        type: "object",
        properties: {
          submolt: { type: "string", title: "Target submolt", maxLength: 80, placeholder: "builders" },
        },
      },
    },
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
    instagram_standalone: "instagram-standalone",
    ig_standalone: "instagram-standalone",
    tiktok_business: "tiktok-business",
    tt_business: "tiktok-business",
    warpcast: "farcaster",
    wrapcast: "farcaster",
    warpcast_com: "farcaster",
    farcaster_xyz: "farcaster",
    dribbble_com: "dribbble",
    twitch_tv: "twitch",
    kick_com: "kick",
    whop_com: "whop",
    vkontakte: "vk",
    vk_com: "vk",
    mewe_com: "mewe",
    moltbook_com: "moltbook",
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

  const PARITY_MODULES = Object.freeze([
    "./composer-rich.js",
    "./automations-ui.js",
    "./agents-hub.js",
    "./trust-audit.js",
    "./media-studio.js",
    "./copilot-ui.js",
    "./i18n-rtl.js",
    "./voice-copilot.js",
  ]);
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
    const serverConns = hooks?.getConnections?.() || [];
    const verified = serverConns.filter(c => hooks?.isVerifiedConnection?.(c));
    const verifiedCount = verified.length;
    const connectedDirect = verified.filter(c => c.provider === "direct").length;
    strip.textContent = "";
    const row = el("div", "row");
    const info = el("div", "flex1");
    const title = el("strong", "", signedIn ? "Provider connections" : "Local browser accounts");
    const desc = el(
      "p",
      "sub",
      signedIn
        ? `${verifiedCount} verified provider connection${verifiedCount === 1 ? "" : "s"} · ${connectedDirect} verified direct account${connectedDirect === 1 ? "" : "s"}. Verified access does not enable automatic publishing by itself.`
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
    const connectedTier1Count = tier1Channels.filter(c => getDirectListForSlug(c.id).some(row => hooks?.isVerifiedConnection?.(row))).length;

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
    const connected = conns.some(row => hooks?.isVerifiedConnection?.(row));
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
        connected ? "Connected" : signedIn ? conns.length ? "Needs attention" : "Not connected" : "Server needed"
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
      const oauthBtn = el("button", "btn small", "OAuth2 / BYOK");
      oauthBtn.type = "button";
      oauthBtn.disabled = signedIn && !canManage;
      oauthBtn.addEventListener("click", () => focusOAuthPanel(ch.id));
      const infoBtn = el("button", "ghost small", "Manage via Connections");
      infoBtn.type = "button";
      infoBtn.disabled = signedIn && !canManage;
      infoBtn.addEventListener("click", () => {
        if (hooks?.connectStandardPlatform) hooks.connectStandardPlatform(ch.label, "", infoBtn);
      });
      footerActs.append(oauthBtn, infoBtn);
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

  // ---------- Phase 4: Tier-2 OAuth2 / BYOK / multiAdd / Client Connect Link / Scope Check (#s-connect) ----------

  const OAUTH_PROVIDERS = Object.freeze([
    { id: "instagram", label: "Instagram (Facebook Business)" },
    { id: "instagram-standalone", label: "Instagram Standalone" },
    { id: "facebook_page", label: "Facebook Page" },
    { id: "threads", label: "Threads" },
    { id: "linkedin_profile", label: "LinkedIn Profile" },
    { id: "linkedin_page", label: "LinkedIn Page" },
    { id: "youtube", label: "YouTube" },
    { id: "tiktok", label: "TikTok" },
    { id: "tiktok-business", label: "TikTok Business" },
    { id: "pinterest", label: "Pinterest" },
    { id: "reddit", label: "Reddit" },
    { id: "gbp", label: "Google Business Profile" },
    { id: "tumblr", label: "Tumblr" },
    { id: "x", label: "X (Twitter BYO)" },
    { id: "farcaster", label: "Farcaster (Neynar)" },
    { id: "dribbble", label: "Dribbble" },
    { id: "twitch", label: "Twitch" },
    { id: "kick", label: "Kick" },
    { id: "whop", label: "Whop" },
    { id: "vk", label: "VK" },
    { id: "mewe", label: "MeWe" },
    { id: "moltbook", label: "Moltbook" },
  ]);

  const MIGRATION_TARGETS = Object.freeze([
    { id: "tiktok-business", label: "TikTok Business" },
    { id: "instagram-standalone", label: "Instagram Standalone" },
    { id: "instagram", label: "Instagram (Facebook Business)" },
    { id: "tiktok", label: "TikTok (Standard)" },
    { id: "linkedin_page", label: "LinkedIn Page" },
    { id: "linkedin_profile", label: "LinkedIn Profile" },
  ]);

  let activeOAuthTab = "byok"; // "byok" | "links" | "scopes"
  let selectedOAuthProvider = "instagram";
  let byokApps = [];
  let byokEnvProviders = [];
  let oauthPanelError = "";
  let oauthPanelBusy = false;
  let pendingOAuthStart = null; // memory-only, cleared on pagehide
  const metaSelections = new Map(); // one-time handles in memory, never in browser storage
  let metaCallbackSelection = null;
  let clientConnectLinks = [];
  let latestCreatedConnectLink = null; // memory-only, cleared on pagehide
  let scopeCheckByConnId = new Map();
  let migrateFeedbackByConnId = new Map();

  function wsQueryString(extraParams) {
    const params = new URLSearchParams();
    const wsId = activeWorkspaceId();
    if (wsId) params.set("workspace_id", String(wsId));
    if (extraParams && typeof extraParams === "object") {
      for (const [k, v] of Object.entries(extraParams)) {
        if (v !== undefined && v !== null && String(v) !== "") params.set(k, String(v));
      }
    }
    const qs = params.toString();
    return qs ? "?" + qs : "";
  }

  function safeExternalHttpUrl(raw) {
    const val = String(raw || "").trim();
    if (!val || CONTROL_CHARS_RE.test(val)) return "";
    try {
      const u = new URL(val);
      const local = u.protocol === "http:" && ["localhost", "127.0.0.1"].includes(u.hostname);
      if (u.protocol !== "https:" && !local) return "";
      if (u.username || u.password) return "";
      return u.href;
    } catch {
      return "";
    }
  }

  function copyToClipboard(text, btn, okMsg) {
    const val = String(text || "");
    if (!val) return;
    const finish = () => {
      if (btn && btn.isConnected) {
        const orig = btn.dataset.origLabel || btn.textContent;
        btn.dataset.origLabel = orig;
        btn.textContent = "Copied";
        setTimeout(() => {
          if (btn.isConnected) btn.textContent = orig;
        }, 1600);
      }
      hooks?.toast?.(okMsg || "Copied.");
    };
    if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard.writeText(val).then(finish).catch(() => hooks?.toast?.("Clipboard unavailable."));
    } else {
      hooks?.toast?.("Clipboard unavailable.");
    }
  }

  function providerDisplayName(slug) {
    const hit = OAUTH_PROVIDERS.find((p) => p.id === slug) || findChannel(slug);
    return hit ? hit.label : String(slug || "Channel");
  }

  function formatShortDate(iso) {
    if (!iso) return "—";
    try {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return String(iso);
      return d.toLocaleString("en", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
    } catch {
      return String(iso);
    }
  }

  function focusOAuthPanel(providerSlug) {
    if (providerSlug && OAUTH_PROVIDERS.some((p) => p.id === providerSlug)) {
      selectedOAuthProvider = providerSlug;
    }
    activeOAuthTab = "byok";
    renderOAuthConnectPanel();
    const panel = document.getElementById("oauth-connect-panel");
    const title = document.getElementById("oa-panel-title");
    if (panel && !panel.hidden) {
      panel.scrollIntoView({ behavior: "smooth", block: "start" });
      title?.focus();
    }
  }

  function ensureOAuthConnectPanel() {
    let panel = document.getElementById("oauth-connect-panel");
    if (panel) return panel;
    const section = document.getElementById("s-connect");
    if (!section) return null;
    panel = el("section", "panel oa-panel");
    panel.id = "oauth-connect-panel";
    panel.setAttribute("aria-labelledby", "oa-panel-title");
    const directPanel = document.getElementById("direct-connect-panel");
    if (directPanel) directPanel.after(panel);
    else section.appendChild(panel);
    return panel;
  }

  async function loadOAuthByokApps() {
    if (!isSignedIn() || !hooks?.beFetch) {
      byokApps = [];
      byokEnvProviders = [];
      renderOAuthConnectPanel();
      return [];
    }
    oauthPanelBusy = true;
    oauthPanelError = "";
    try {
      const res = await hooks.beFetch("/api/oauth-apps/byok" + wsQueryString());
      byokApps = Array.isArray(res?.apps) ? res.apps : [];
      byokEnvProviders = Array.isArray(res?.env_fallback_providers) ? res.env_fallback_providers : [];
    } catch (err) {
      oauthPanelError = err?.message || "Could not load BYOK OAuth apps.";
    } finally {
      oauthPanelBusy = false;
    }
    renderOAuthConnectPanel();
    return byokApps;
  }

  async function loadClientConnectLinks() {
    if (!isSignedIn() || !hooks?.beFetch || !canManageConnections()) {
      clientConnectLinks = [];
      renderOAuthConnectPanel();
      return [];
    }
    try {
      const res = await hooks.beFetch("/api/integrations/connect-link" + wsQueryString());
      clientConnectLinks = Array.isArray(res?.links) ? res.links : [];
    } catch {
      clientConnectLinks = [];
    }
    renderOAuthConnectPanel();
    return clientConnectLinks;
  }

  function renderOAuthConnectPanel() {
    const panel = ensureOAuthConnectPanel();
    if (!panel) return;
    const section = document.getElementById("s-connect");
    const scoped = Boolean(section && section.hasAttribute("data-account-scope"));
    panel.hidden = scoped;
    if (scoped) return;

    const signedIn = isSignedIn();
    const canManage = !signedIn || canManageConnections();
    const frag = document.createDocumentFragment();

    const head = el("div", "dc-head");
    const titleWrap = el("div");
    const h2 = el("h2", "", "Tier-2 OAuth2, BYOK Apps & Client Connect");
    h2.id = "oa-panel-title";
    h2.tabIndex = -1;
    const sub = el(
      "p",
      "sub",
      "Connect Tier-2 platforms with PKCE OAuth2 using workspace BYOK apps, save multiple pages atomically (multiAdd), generate 1-hour passwordless client onboarding links, and verify scopes or migrate providers in place."
    );
    titleWrap.append(h2, sub);

    const badges = el("div", "dc-badges");
    const appBadge = el("span", "dc-tier", `${byokApps.length} BYOK apps`);
    appBadge.dataset.tier = "2";
    badges.appendChild(appBadge);
    if (signedIn) {
      const refBtn = el("button", "ghost small", oauthPanelBusy ? "Refreshing..." : "Refresh");
      refBtn.type = "button";
      refBtn.disabled = oauthPanelBusy;
      refBtn.addEventListener("click", () => {
        void loadOAuthByokApps();
        if (canManage) void loadClientConnectLinks();
      });
      badges.appendChild(refBtn);
    }
    head.append(titleWrap, badges);
    frag.appendChild(head);

    if (!signedIn) {
      const notice = el("div", "dc-notice");
      notice.setAttribute("role", "status");
      const msg = el("span", "", "Sign in to your OmniSocial server in Settings to store AES-256-GCM encrypted BYOK OAuth apps, start PKCE flows, and mint 1-hour client connect links.");
      const btn = el("button", "ghost small", "Sign in in Settings");
      btn.type = "button";
      btn.addEventListener("click", () => hooks?.openSettings?.(true));
      notice.append(msg, btn);
      frag.appendChild(notice);
      panel.replaceChildren(frag);
      return;
    }

    if (oauthPanelError) {
      const errBox = el("p", "field-error", oauthPanelError);
      errBox.setAttribute("role", "alert");
      frag.appendChild(errBox);
    }

    const tabs = el("div", "oa-tabs");
    tabs.setAttribute("role", "tablist");
    tabs.setAttribute("aria-label", "Tier-2 OAuth2 tools");
    const tabDefs = [
      ["byok", "BYOK Apps & OAuth2 Start"],
      ["links", "1-Hr Client Connect Links"],
      ["scopes", "Scope Check & Migrate"],
    ];
    for (const [tid, label] of tabDefs) {
      const tb = el("button", "", label);
      tb.type = "button";
      tb.setAttribute("role", "tab");
      tb.setAttribute("aria-selected", String(activeOAuthTab === tid));
      tb.addEventListener("click", () => {
        activeOAuthTab = tid;
        renderOAuthConnectPanel();
        if (tid === "byok") void loadOAuthByokApps();
        else if (tid === "links" && canManage) void loadClientConnectLinks();
      });
      tabs.appendChild(tb);
    }
    frag.appendChild(tabs);

    if (activeOAuthTab === "byok") {
      frag.appendChild(buildOAuthByokPane(canManage));
    } else if (activeOAuthTab === "links") {
      frag.appendChild(buildClientLinksPane(canManage));
    } else {
      frag.appendChild(buildScopeMigratePane(canManage));
    }

    panel.replaceChildren(frag);
  }

  const validFacebookSelectionToken = value => /^omni_sel_[A-Za-z0-9_-]{32}$/.test(value);
  function takeMetaSelection() {
    const url = new URL(location.href);
    const args = url.hash.startsWith("#connect?") ? new URLSearchParams(url.hash.slice(9)) : url.searchParams;
    const provider = args.get("connected") || "";
    if (!["facebook", "facebook_page", "facebook-page", "instagram", "instagram-standalone"].includes(provider)) return null;
    if (args === url.searchParams && !args.has("selection_token")) return null;
    const token = args.get("selection_token") || "";
    if (args !== url.searchParams) url.hash = "#connect";
    else { args.delete("selection_token"); args.delete("connected"); }
    history.replaceState(history.state, "", url);
    if (provider === "instagram-standalone") return null;
    return validFacebookSelectionToken(token) ? {provider:provider==="instagram"?"instagram":"facebook",token} : null;
  }
  // Remove OAuth callback credentials from the browser URL before normal routing.
  metaCallbackSelection = takeMetaSelection();
  function facebookManagerReturnUrl(provider) {
    if (!["facebook","facebook_page","facebook-page","instagram","instagram-standalone"].includes(provider)) return {};
    const here = new URL(location.pathname, location.origin);
    here.hash = "#connect";
    return {return_url:here.href};
  }

  function buildFacebookPageChooser(canManage, provider="facebook") {
    const instagram = provider === "instagram";
    const platform = instagram ? "Instagram" : "Facebook Page";
    const plural = instagram ? "Instagram accounts" : "Pages";
    const source = instagram ? "Instagram (Facebook Login)" : "Facebook";
    const root = el("details", "composer-tools facebook-page-chooser");
    root.dataset.provider = provider;
    root.append(el("summary", "", instagram ? "Choose linked Instagram accounts" : "Choose Facebook Pages"));
    const ctx = () => ({ workspace: activeWorkspaceId(), base: safeServerBaseUrl(), token: hooks?.getBackend?.()?.token || "" });
    const initial = ctx();
    const same = (a,b) => Boolean(a && b && a.workspace === b.workspace && a.base === b.base && a.token === b.token);
    const callbackToken = canManage && initial.workspace && initial.token && metaCallbackSelection?.provider === provider
      ? metaCallbackSelection.token : "";
    if (callbackToken) metaCallbackSelection = null;
    if (metaSelections.has(provider) && !same(metaSelections.get(provider).scope,initial)) metaSelections.delete(provider);
    if (callbackToken) metaSelections.set(provider,{
      scope:initial,value:callbackToken,pages:[],selected:new Set(),busy:false,autoPreview:true,
    });
    const inputId = "oa-"+provider+"-selection-token";
    const manual = el("div", "field");
    const label = el("label", "flabel", "One-time selection code");
    label.htmlFor = inputId;
    const input = el("input");
    input.type = "password"; input.id = inputId; input.autocomplete = "off";
    input.placeholder = "From the " + source + " authorization result";
    manual.append(label,input);
    const description = el("p","hintline",instagram
      ? "Choose only the professional accounts you mean to connect. The Facebook Page is shown so you can check which account you are choosing."
      : "Choose only the Pages you mean to connect. Messenger also needs permission from Meta.");
    const status = el("p", "hintline");
    status.setAttribute("role", "status");
    const fieldset = el("fieldset", "facebook-page-options");
    fieldset.append(el("legend", "", "Available "+plural+""));
    const get = el("button", "ghost small", "Load available "+plural+"");
    get.type = "button";
    const save = el("button", "btn small", "Connect selected "+plural+"");
    save.type = "button";
    const cancel = el("button", "plain", instagram ? "Cancel Instagram selection" : "Cancel Page selection");
    cancel.type = "button";
    root.append(description,manual,fieldset,status,get,save,cancel);
    let selection = metaSelections.get(provider) || null;
    if (selection) root.open = true;
    function hasScope() {
      return Boolean(canManage && canManageConnections() && initial.workspace && initial.token && same(initial,ctx()));
    }
    function active(target) {
      return hasScope() && selection === target && metaSelections.get(provider) === target;
    }
    function refreshChoice() {
      const count = selection?.selected.size || 0;
      manual.hidden = Boolean(selection?.value);
      get.hidden = Boolean(selection?.pages.length);
      get.disabled = !hasScope() || Boolean(selection?.busy);
      save.hidden = !selection?.pages.length;
      save.disabled = !hasScope() || !count || Boolean(selection?.busy);
      cancel.hidden = !selection?.value || Boolean(selection?.busy);
      fieldset.hidden = !selection?.pages.length;
    }
    function paintPages() {
      for (const item of [...fieldset.children].slice(1)) item.remove();
      fieldset.disabled = !hasScope();
      for (const page of selection?.pages || []) {
        const row = el("label", "facebook-page-choice");
        const checkbox = el("input");
        checkbox.type = "checkbox";
        checkbox.checked = selection.selected.has(page.id);
        const name = el("span", "", page.name + (page.pageName ? " · " + page.pageName : "") + " · ID " + page.id);
        row.append(checkbox, name); fieldset.append(row);
        checkbox.addEventListener("change", () => {
          if (!active(selection) || selection.busy) { checkbox.checked=selection.selected.has(page.id); return; }
          if (checkbox.checked && instagram && selection.selected.size >= 8) {
            checkbox.checked = false;
            status.textContent = "Select up to eight Instagram accounts at a time.";
            return;
          }
          if (checkbox.checked) selection.selected.add(page.id);
          else selection.selected.delete(page.id);
          refreshChoice();
        });
      }
      refreshChoice();
    }
    const request = (suffix,target,values={}) => hooks.beFetch("/api/oauth/connect/"+provider+"/pages"+suffix, {
      method:"POST", quietRead:suffix==="/preview", redirect:"error",
      body:JSON.stringify({workspace_id:initial.workspace,selection_token:target.value,...values}),
    });
    async function preview() {
      if (!hasScope()) return;
      const value = selection?.value || input.value.trim();
      if (!validFacebookSelectionToken(value)) {
        status.textContent = "Enter the one-time code from the "+source+" authorization result.";
        return;
      }
      const target = selection || {scope:initial,value,pages:[],selected:new Set(),busy:false};
      if (target.busy) return;
      input.value = "";
      selection=target; metaSelections.set(provider,target);
      target.busy=true; target.autoPreview=false; refreshChoice();
      status.textContent="Loading "+plural+"…";
      try {
        const res=await request("/preview",target);
        if (!active(target)) return;
        if (res?.ok !== true || res.provider !== provider || !Array.isArray(res.pages) || res.pages.length>200)
          throw Error("Invalid Page selection");
        target.pages=res.pages.filter(p=>p?.platform===platform && typeof p.external_account_id==="string"
          && /^[1-9][0-9]{0,79}$/.test(p.external_account_id)).map(p=>({
            id:p.external_account_id, name:String(instagram?p.handle||p.name||platform:p.name||p.handle||platform).slice(0,160),
            pageName:instagram ? String(p.page_name||"").slice(0,120) : "",
          }));
        target.pages=[...new Map(target.pages.map(p=>[p.id,p])).values()];
        status.textContent=target.pages.length ? (instagram ? "Nothing connects until you confirm an account." : "Nothing connects until you select and confirm a Page.") : "No eligible "+plural+" were returned. Restart "+source+" authorization.";
        paintPages();
      } catch {
        if (active(target)) status.textContent="Could not load this selection. Retry or restart "+source+" authorization if the code expired.";
      } finally {
        target.busy=false;
        if (active(target)) {
          if (root.isConnected) refreshChoice();
          else renderOAuthConnectPanel();
        }
      }
    }
    get.addEventListener("click", () => void preview());
    cancel.addEventListener("click", () => {
      if (!hasScope() || !selection || selection.busy) return;
      metaSelections.delete(provider); selection=null;
      status.textContent="Selection cleared. No "+plural+" were connected.";
      paintPages(); input.focus();
    });
    save.addEventListener("click", async () => {
      const target=selection;
      if (!target || !active(target) || target.busy || !target.selected.size) return;
      const ids=[...target.selected];
      target.busy=true; refreshChoice();
      status.textContent="Connecting selected "+plural+"…";
      try {
        const result=await request("",target,{selected_ids:ids});
        if(!active(target))return;
        const connections=Array.isArray(result?.connections) ? result.connections : [];
        const confirmed=new Set(connections
          .filter(row=>row?.platform===platform && row.status==="connected")
          .map(row=>String(row.external_account_id||"")));
        const stored=result?.ok===true && confirmed.size===ids.length && ids.every(id=>confirmed.has(id)) ? ids.length : 0;
        metaSelections.delete(provider); selection=null;
        paintPages();
        if (stored === ids.length) status.textContent=stored===1?(instagram?"Instagram account connected.":"Facebook Page connected."):("Selected "+(instagram?plural:"Facebook Pages")+" connected.");
        else status.textContent="The server did not confirm every selection. Check Connections before trying again.";
        hooks.toast?.(status.textContent);
        try { await hooks.reloadConnections?.(); } catch { /* canonical Connections remain available */ }
      } catch {
        if (active(target)) status.textContent="Connection not confirmed. Check Connections before restarting authorization.";
      } finally {
        target.busy=false;
        if (active(target)) refreshChoice();
      }
    });
    paintPages();
    if (selection?.autoPreview) queueMicrotask(() => { if (root.isConnected) void preview(); });
    if (!canManage) {
      manual.hidden=true; get.hidden=true;
      status.textContent="A workspace owner or admin can connect "+plural+".";
    }
    return root;
  }

  function buildOAuthByokPane(canManage) {
    const wrap = el("div", "dc-form-grid");

    // 1. Configure BYOK App + Start OAuth2 Card
    const formCard = el("div", "oa-card");
    formCard.appendChild(el("h3", "dc-card-title", "Workspace BYOK OAuth App & PKCE Connect"));
    formCard.appendChild(el("p", "hintline", "Client secrets are encrypted server-side with AES-256-GCM and never written to browser storage."));

    const form = el("form", "ah-form");
    form.noValidate = true;

    const grid = el("div", "cr-grid-2");

    const provWrap = el("div", "field");
    const provLbl = el("label", "flabel", "Tier-2 Provider");
    provLbl.htmlFor = "oa-byok-provider";
    const provSel = el("select");
    provSel.id = "oa-byok-provider";
    for (const p of OAUTH_PROVIDERS) {
      const opt = document.createElement("option");
      opt.value = p.id;
      opt.textContent = p.label;
      provSel.appendChild(opt);
    }
    provSel.value = selectedOAuthProvider;
    provSel.addEventListener("change", () => {
      selectedOAuthProvider = provSel.value;
    });
    provWrap.append(provLbl, provSel);

    const cidWrap = el("div", "field");
    const cidLbl = el("label", "flabel", "OAuth Client ID");
    cidLbl.htmlFor = "oa-byok-client-id";
    const cidInp = el("input");
    cidInp.id = "oa-byok-client-id";
    cidInp.type = "text";
    cidInp.autocomplete = "off";
    cidInp.spellcheck = false;
    cidInp.placeholder = "Paste provider Client ID / App ID";
    cidWrap.append(cidLbl, cidInp);

    const secWrap = el("div", "field");
    const secLbl = el("label", "flabel", "OAuth Client Secret");
    secLbl.htmlFor = "oa-byok-secret";
    const secRow = el("div", "dc-secret-row");
    const secInp = el("input");
    secInp.id = "oa-byok-secret";
    secInp.type = "password";
    secInp.autocomplete = "new-password";
    secInp.spellcheck = false;
    secInp.placeholder = "Encrypted server-side (optional for public PKCE)";
    const secToggle = el("button", "ghost small", "Show");
    secToggle.type = "button";
    secToggle.addEventListener("click", () => {
      const reveal = secInp.type === "password";
      secInp.type = reveal ? "text" : "password";
      secToggle.textContent = reveal ? "Hide" : "Show";
    });
    secRow.append(secInp, secToggle);
    secWrap.append(secLbl, secRow);

    const redirWrap = el("div", "field");
    const redirLbl = el("label", "flabel", "Redirect URI override (optional)");
    redirLbl.htmlFor = "oa-byok-redirect";
    const redirInp = el("input");
    redirInp.id = "oa-byok-redirect";
    redirInp.type = "url";
    redirInp.autocomplete = "off";
    redirInp.placeholder = "Defaults to <server>/api/oauth/connect/<provider>/callback";
    redirWrap.append(redirLbl, redirInp);

    grid.append(provWrap, cidWrap, secWrap, redirWrap);

    const scopesWrap = el("div", "field");
    const scopesLbl = el("label", "flabel", "Custom scopes override (optional, comma or space separated)");
    scopesLbl.htmlFor = "oa-byok-scopes";
    const scopesInp = el("input");
    scopesInp.id = "oa-byok-scopes";
    scopesInp.type = "text";
    scopesInp.autocomplete = "off";
    scopesInp.placeholder = "Leave blank to use safe adapter defaults";
    scopesWrap.append(scopesLbl, scopesInp);
    const messenger = el("input");
    messenger.type = "checkbox";
    const messengerLabel = el("label", "facebook-page-choice");
    const messengerText=el("span");
    messengerLabel.append(messenger,messengerText);
    const paintMessenger = () => {
      const linkedInstagram=provSel.value==="instagram";
      messengerLabel.hidden = !["facebook","facebook_page","facebook-page","instagram"].includes(provSel.value);
      messengerText.textContent=linkedInstagram
        ? "Also request Instagram permission to read messages in Inbox"
        : "Also request access to read Messenger conversations";
      messenger.checked=false;
    };
    provSel.addEventListener("change",paintMessenger);
    paintMessenger();
    const commentsGrant = el("input");
    commentsGrant.type = "checkbox";
    const commentsGrantLabel = el("label", "facebook-page-choice");
    commentsGrantLabel.append(commentsGrant, el("span", "", "Also authorize reading comments on owned Instagram posts"));
    function paintCommentsGrant() {
      commentsGrantLabel.hidden = provSel.value !== "instagram-standalone";
      commentsGrant.checked = false;
    }
    provSel.addEventListener("change", paintCommentsGrant);
    paintCommentsGrant();

    const statusMsg = el("p", "dc-status-msg");
    statusMsg.setAttribute("role", "status");
    const errMsg = el("p", "field-error");
    errMsg.setAttribute("role", "alert");

    const acts = el("div", "dc-actions");
    const saveBtn = el("button", "btn small", "Save BYOK app");
    saveBtn.type = "submit";
    saveBtn.disabled = !canManage;

    const startBtn = el("button", "ghost small", "Start OAuth2 (PKCE)");
    startBtn.type = "button";
    startBtn.disabled = !canManage;
    startBtn.addEventListener("click", async () => {
      errMsg.textContent = "";
      statusMsg.textContent = "Starting OAuth2 PKCE flow...";
      statusMsg.dataset.state = "busy";
      startBtn.disabled = true;
      try {
        const provider = provSel.value;
        const wsId = activeWorkspaceId();
        const body = {
          ...(wsId ? { workspace_id: wsId } : {}),
          ...(redirInp.value.trim() ? { redirect_uri: redirInp.value.trim() } : {}),
          ...(scopesInp.value.trim() ? { scopes: scopesInp.value.trim() } : {}),
          ...facebookManagerReturnUrl(provider),
          ...(messenger.checked && !messengerLabel.hidden ? (provider==="instagram" ? {instagram_messenger:true} : {facebook_messenger:true}) : {}),
          ...(commentsGrant.checked && !commentsGrantLabel.hidden ? { instagram_comments: true } : {}),
        };
        const res = await hooks.beFetch("/api/oauth/connect/" + encodeURIComponent(provider) + "/start", {
          method: "POST",
          body: JSON.stringify(body),
        });
        const authUrl = safeExternalHttpUrl(res?.authorization_url || res?.url || "");
        pendingOAuthStart = { provider, authorization_url: authUrl, state: res?.state || "" };
        statusMsg.textContent = authUrl
          ? `PKCE session created for ${providerDisplayName(provider)}.`
          : `OAuth start returned for ${providerDisplayName(provider)}.`;
        statusMsg.dataset.state = "ok";
        renderOAuthConnectPanel();
        if (authUrl && typeof window !== "undefined") {
          window.open(authUrl, "_blank", "noopener,noreferrer");
        }
      } catch (err) {
        errMsg.textContent = err?.message || "Could not start OAuth2 flow.";
        statusMsg.textContent = "";
      } finally {
        if (startBtn.isConnected) startBtn.disabled = !canManage;
      }
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      errMsg.textContent = "";
      statusMsg.textContent = "";
      if (!canManage) {
        errMsg.textContent = "Workspace admin or owner permission required.";
        return;
      }
      const provider = provSel.value;
      const clientId = cidInp.value.trim();
      const clientSecret = secInp.value.trim();
      if (!clientId) {
        errMsg.textContent = "OAuth Client ID is required.";
        cidInp.focus();
        return;
      }
      saveBtn.disabled = true;
      statusMsg.textContent = "Encrypting and saving BYOK OAuth app...";
      statusMsg.dataset.state = "busy";
      try {
        const wsId = activeWorkspaceId();
        await hooks.beFetch("/api/oauth-apps/byok", {
          method: "POST",
          body: JSON.stringify({
            ...(wsId ? { workspace_id: wsId } : {}),
            provider,
            client_id: clientId,
            client_secret: clientSecret,
            redirect_uri: redirInp.value.trim(),
            scopes_override: scopesInp.value.trim(),
            enabled: true,
          }),
        });
        // Wipe secret DOM input immediately after save.
        secInp.value = "";
        cidInp.value = "";
        hooks.toast?.(`Saved encrypted BYOK OAuth app for ${providerDisplayName(provider)}.`);
        await loadOAuthByokApps();
      } catch (err) {
        errMsg.textContent = err?.message || "Could not save BYOK OAuth app.";
        statusMsg.textContent = "";
      } finally {
        if (saveBtn.isConnected) saveBtn.disabled = !canManage;
      }
    });

    acts.append(saveBtn, startBtn);
    form.append(grid, scopesWrap, messengerLabel, commentsGrantLabel, errMsg, statusMsg, acts);
    formCard.appendChild(form);

    if (pendingOAuthStart && pendingOAuthStart.authorization_url) {
      const box = el("div", "oa-link-box");
      box.appendChild(el("strong", "", `Active PKCE Authorization URL (${providerDisplayName(pendingOAuthStart.provider)})`));
      const code = el("div", "oa-link-code", pendingOAuthStart.authorization_url);
      const rowActs = el("div", "dc-actions");
      const openLink = el("a", "btn small", "Open authorization page");
      openLink.href = pendingOAuthStart.authorization_url;
      openLink.target = "_blank";
      openLink.rel = "noopener noreferrer";
      const copyBtn = el("button", "ghost small", "Copy URL");
      copyBtn.type = "button";
      copyBtn.addEventListener("click", () => copyToClipboard(pendingOAuthStart.authorization_url, copyBtn, "Authorization URL copied."));
      const clearBtn = el("button", "ghost small", "Dismiss");
      clearBtn.type = "button";
      clearBtn.addEventListener("click", () => {
        pendingOAuthStart = null;
        renderOAuthConnectPanel();
      });
      rowActs.append(openLink, copyBtn, clearBtn);
      box.append(code, rowActs);
      formCard.appendChild(box);
    }

    wrap.appendChild(formCard);

    // 2. Configured BYOK Apps List + multiAdd Pages Commit
    const listCard = el("div", "oa-card oa-card-muted");
    listCard.appendChild(el("h3", "dc-card-title", "Configured BYOK OAuth Apps"));
    if (byokEnvProviders.length) {
      listCard.appendChild(el("p", "hintline", "Server environment fallback configured for: " + byokEnvProviders.join(", ")));
    }
    if (!byokApps.length) {
      listCard.appendChild(el("p", "meta-text", "No workspace BYOK OAuth apps saved yet. Add one above or configure server environment credentials."));
    } else {
      const appGrid = el("div", "oa-grid");
      for (const appRow of byokApps) {
        const card = el("div", "oa-card");
        const top = el("div", "oa-row");
        top.appendChild(el("strong", "", providerDisplayName(appRow.provider)));
        const pill = el("span", "dc-tier", appRow.has_secret ? "Secret encrypted" : "Public PKCE");
        pill.dataset.tier = "1";
        top.appendChild(pill);
        card.appendChild(top);
        card.appendChild(el("p", "meta-text", `Client ID: ${appRow.client_id || "—"}`));
        if (canManage) {
          const rowActs = el("div", "dc-actions");
          const goBtn = el("button", "btn small", "Connect");
          goBtn.type = "button";
          goBtn.addEventListener("click", () => {
            selectedOAuthProvider = appRow.provider;
            renderOAuthConnectPanel();
            void (async () => {
              try {
                const wsId = activeWorkspaceId();
                const res = await hooks.beFetch("/api/oauth/connect/" + encodeURIComponent(appRow.provider) + "/start", {
                  method: "POST",
                  body: JSON.stringify({ ...(wsId ? { workspace_id: wsId } : {}), ...facebookManagerReturnUrl(appRow.provider) }),
                });
                const authUrl = safeExternalHttpUrl(res?.authorization_url || "");
                pendingOAuthStart = { provider: appRow.provider, authorization_url: authUrl, state: res?.state || "" };
                renderOAuthConnectPanel();
                if (authUrl) window.open(authUrl, "_blank", "noopener,noreferrer");
              } catch (err) {
                hooks.toast?.("OAuth start failed: " + (err?.message || "Server error."));
              }
            })();
          });
          const rmBtn = el("button", "ghost small danger-text", "Remove");
          rmBtn.type = "button";
          rmBtn.addEventListener("click", async () => {
            rmBtn.disabled = true;
            try {
              await hooks.beFetch("/api/oauth-apps/byok/" + encodeURIComponent(String(appRow.provider)) + wsQueryString(), { method: "DELETE" });
              hooks.toast?.(`Removed BYOK app for ${providerDisplayName(appRow.provider)}.`);
              await loadOAuthByokApps();
            } catch (err) {
              hooks.toast?.("Could not remove BYOK app: " + (err?.message || "Server error."));
            } finally {
              if (rmBtn.isConnected) rmBtn.disabled = false;
            }
          });
          rowActs.append(goBtn, rmBtn);
          card.appendChild(rowActs);
        }
        appGrid.appendChild(card);
      }
      listCard.appendChild(appGrid);
    }

    listCard.appendChild(buildFacebookPageChooser(canManage));
    listCard.appendChild(buildFacebookPageChooser(canManage,"instagram"));

    // PZ-038 multiAdd page selection commit helper (for callbacks returning a selection_token)
    const multiDetails = el("details", "composer-tools");
    multiDetails.appendChild(el("summary", "", "Complete multiAdd Page Selection (PZ-038)"));
    const multiForm = el("form", "ah-form");
    multiForm.noValidate = true;
    const mGrid = el("div", "cr-grid-2");

    const mpWrap = el("div", "field");
    const mpLbl = el("label", "flabel", "Provider");
    mpLbl.htmlFor = "oa-multi-provider";
    const mpSel = el("select");
    mpSel.id = "oa-multi-provider";
    for (const p of OAUTH_PROVIDERS.filter((x) => ["linkedin_page", "youtube", "gbp", "tumblr", "pinterest"].includes(x.id))) {
      const opt = document.createElement("option");
      opt.value = p.id;
      opt.textContent = p.label;
      mpSel.appendChild(opt);
    }
    mpWrap.append(mpLbl, mpSel);

    const mtWrap = el("div", "field");
    const mtLbl = el("label", "flabel", "Selection token from OAuth callback");
    mtLbl.htmlFor = "oa-multi-token";
    const mtInp = el("input");
    mtInp.id = "oa-multi-token";
    mtInp.type = "password";
    mtInp.autocomplete = "off";
    mtInp.placeholder = "Paste selection_token";
    const urlParams = typeof location !== "undefined" ? new URLSearchParams(location.search) : null;
    if (urlParams && urlParams.get("selection_token")) {
      mtInp.value = urlParams.get("selection_token");
      multiDetails.open = true;
    }
    mtWrap.append(mtLbl, mtInp);
    mGrid.append(mpWrap, mtWrap);

    const idsWrap = el("div", "field");
    const idsLbl = el("label", "flabel", "Selected Page / Organization IDs (comma-separated)");
    idsLbl.htmlFor = "oa-multi-ids";
    const idsInp = el("input");
    idsInp.id = "oa-multi-ids";
    idsInp.type = "text";
    idsInp.placeholder = "page_101, page_202";
    idsWrap.append(idsLbl, idsInp);

    const mErr = el("p", "field-error");
    mErr.setAttribute("role", "alert");
    const mBtn = el("button", "btn small", "Save selected pages (multiAdd)");
    mBtn.type = "submit";
    mBtn.disabled = !canManage;

    multiForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      mErr.textContent = "";
      const token = mtInp.value.trim();
      const ids = idsInp.value.split(",").map((s) => s.trim()).filter(Boolean);
      if (!token || !ids.length) {
        mErr.textContent = "Enter both the selection token and at least one page ID.";
        return;
      }
      mBtn.disabled = true;
      try {
        const wsId = activeWorkspaceId();
        const res = await hooks.beFetch("/api/oauth/connect/" + encodeURIComponent(mpSel.value) + "/pages", {
          method: "POST",
          body: JSON.stringify({
            ...(wsId ? { workspace_id: wsId } : {}),
            selection_token: token,
            selected_ids: ids,
          }),
        });
        mtInp.value = "";
        idsInp.value = "";
        hooks.toast?.(`Saved ${res?.saved?.length || ids.length} page connection(s).`);
        await hooks.reloadConnections?.();
      } catch (err) {
        mErr.textContent = err?.message || "Could not complete multiAdd page selection.";
      } finally {
        if (mBtn.isConnected) mBtn.disabled = !canManage;
      }
    });

    multiForm.append(mGrid, idsWrap, mErr, mBtn);
    multiDetails.appendChild(multiForm);
    listCard.appendChild(multiDetails);
    wrap.appendChild(listCard);
    return wrap;
  }

  function buildClientLinksPane(canManage) {
    const wrap = el("div", "dc-form-grid");
    const card = el("div", "oa-card");
    card.appendChild(el("h3", "dc-card-title", "1-Hour Client Connect Links (PZ-039)"));
    card.appendChild(el("p", "hintline", "Send a time-boxed passwordless onboarding link to an agency client so they can authorize their own channels into your workspace."));

    const form = el("form", "ah-form");
    form.noValidate = true;
    const grid = el("div", "cr-grid-2");

    const pWrap = el("div", "field");
    const pLbl = el("label", "flabel", "Restrict to provider (optional)");
    pLbl.htmlFor = "oa-link-provider";
    const pSel = el("select");
    pSel.id = "oa-link-provider";
    pSel.appendChild(new Option("Any configured Tier-2 provider", ""));
    for (const p of OAUTH_PROVIDERS) {
      pSel.appendChild(new Option(p.label, p.id));
    }
    pWrap.append(pLbl, pSel);

    const lWrap = el("div", "field");
    const lLbl = el("label", "flabel", "Client label");
    lLbl.htmlFor = "oa-link-label";
    const lInp = el("input");
    lInp.id = "oa-link-label";
    lInp.type = "text";
    lInp.maxLength = 100;
    lInp.placeholder = "e.g. Acme Q2 Instagram Onboarding";
    lWrap.append(lLbl, lInp);

    const cWrap = el("div", "field");
    const cLbl = el("label", "flabel", "Assign to client group (optional)");
    cLbl.htmlFor = "oa-link-customer";
    const cSel = el("select");
    cSel.id = "oa-link-customer";
    cSel.appendChild(new Option("No client group", ""));
    for (const cust of getCustomersList()) {
      cSel.appendChild(new Option(String(cust.name || cust.id), String(cust.id)));
    }
    cWrap.append(cLbl, cSel);

    const ttlWrap = el("div", "field");
    const ttlLbl = el("label", "flabel", "Link lifetime");
    ttlLbl.htmlFor = "oa-link-ttl";
    const ttlSel = el("select");
    ttlSel.id = "oa-link-ttl";
    ttlSel.appendChild(new Option("1 hour (recommended)", "3600"));
    ttlSel.appendChild(new Option("30 minutes", "1800"));
    ttlSel.appendChild(new Option("15 minutes", "900"));
    ttlWrap.append(ttlLbl, ttlSel);

    grid.append(pWrap, lWrap, cWrap, ttlWrap);

    const multiChkLbl = el("label", "dc-check");
    const multiChk = el("input");
    multiChk.type = "checkbox";
    multiChkLbl.append(multiChk, el("span", "", "Allow client to connect multiple channels with this link"));

    const errEl = el("p", "field-error");
    errEl.setAttribute("role", "alert");
    const createBtn = el("button", "btn small", "Generate 1-hr connect link");
    createBtn.type = "submit";
    createBtn.disabled = !canManage;

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      errEl.textContent = "";
      if (!canManage) {
        errEl.textContent = "Workspace admin or owner permission required.";
        return;
      }
      createBtn.disabled = true;
      try {
        const wsId = activeWorkspaceId();
        const res = await hooks.beFetch("/api/integrations/connect-link", {
          method: "POST",
          body: JSON.stringify({
            ...(wsId ? { workspace_id: wsId } : {}),
            provider: pSel.value,
            label: lInp.value.trim(),
            customer_id: cSel.value || null,
            allow_multiple: Boolean(multiChk.checked),
            ttl_seconds: Number(ttlSel.value) || 3600,
          }),
        });
        latestCreatedConnectLink = {
          id: res?.id,
          url: res?.connect_url || res?.url || (safeServerBaseUrl() + (res?.api_path || "")),
          expires_at: res?.expires_at || "",
          label: res?.label || lInp.value.trim(),
        };
        lInp.value = "";
        hooks.toast?.("1-hour client connect link created.");
        await loadClientConnectLinks();
      } catch (err) {
        errEl.textContent = err?.message || "Could not create client connect link.";
      } finally {
        if (createBtn.isConnected) createBtn.disabled = !canManage;
      }
    });

    form.append(grid, multiChkLbl, errEl, createBtn);
    card.appendChild(form);

    if (latestCreatedConnectLink && latestCreatedConnectLink.url) {
      const box = el("div", "oa-link-box");
      box.appendChild(el("strong", "", "One-Time Shareable Link (shown once — never stored in browser storage)"));
      box.appendChild(el("div", "oa-link-code", latestCreatedConnectLink.url));
      box.appendChild(el("span", "meta-text", "Expires: " + formatShortDate(latestCreatedConnectLink.expires_at)));
      const acts = el("div", "dc-actions");
      const copyBtn = el("button", "btn small", "Copy client link");
      copyBtn.type = "button";
      copyBtn.addEventListener("click", () => copyToClipboard(latestCreatedConnectLink.url, copyBtn, "Client connect link copied."));
      const hideBtn = el("button", "ghost small", "Hide");
      hideBtn.type = "button";
      hideBtn.addEventListener("click", () => {
        latestCreatedConnectLink = null;
        renderOAuthConnectPanel();
      });
      acts.append(copyBtn, hideBtn);
      box.appendChild(acts);
      card.appendChild(box);
    }
    wrap.appendChild(card);

    // Active / Recent Links List
    const listCard = el("div", "oa-card oa-card-muted");
    listCard.appendChild(el("h3", "dc-card-title", "Issued Client Connect Links"));
    if (!clientConnectLinks.length) {
      listCard.appendChild(el("p", "meta-text", "No client connect links issued yet."));
    } else {
      const list = el("div", "list");
      for (const link of clientConnectLinks) {
        const item = el("div", "item" + (link.revoked_at ? " is-revoked" : ""));
        const main = el("div", "main");
        const title = el("div", "title", link.label || (link.provider ? providerDisplayName(link.provider) : "Any Tier-2 channel"));
        const meta = el(
          "div",
          "meta-text",
          `Uses: ${link.use_count || 0}${link.max_uses ? "/" + link.max_uses : ""} · Expires ${formatShortDate(link.expires_at)}${link.revoked_at ? " · Revoked" : ""}`
        );
        main.append(title, meta);
        item.appendChild(main);
        if (canManage && !link.revoked_at) {
          const revBtn = el("button", "ghost small danger-text", "Revoke");
          revBtn.type = "button";
          revBtn.addEventListener("click", async () => {
            revBtn.disabled = true;
            try {
              await hooks.beFetch("/api/integrations/connect-link/" + encodeURIComponent(String(link.id)) + wsQueryString(), { method: "DELETE" });
              hooks.toast?.("Client connect link revoked.");
              await loadClientConnectLinks();
            } catch (err) {
              hooks.toast?.("Could not revoke link: " + (err?.message || "Server error."));
            } finally {
              if (revBtn.isConnected) revBtn.disabled = false;
            }
          });
          item.appendChild(revBtn);
        }
        list.appendChild(item);
      }
      listCard.appendChild(list);
    }
    wrap.appendChild(listCard);
    return wrap;
  }

  function buildScopeMigratePane(canManage) {
    const wrap = el("div", "oa-card");
    wrap.appendChild(el("h3", "dc-card-title", "Incremental Scope Check, Token Refresh & In-Place Migration (PZ-041)"));
    wrap.appendChild(el("p", "hintline", "Inspect missing OAuth2 scopes without disconnecting, refresh expiring tokens, or migrate providers in place (e.g. TikTok -> TikTok Business) while preserving post history."));

    const allConns = (hooks?.getConnections?.() || []).filter((c) => c && c.status !== "disconnected" && c.provider !== "direct");
    if (!allConns.length) {
      wrap.appendChild(el("p", "meta-text", "No Tier-2 OAuth connections found in this workspace yet. Connect a channel first."));
      return wrap;
    }

    const list = el("div", "list");
    for (const conn of allConns) {
      const row = el("div", "item");
      const main = el("div", "main");
      const title = el("div", "title", `${conn.platform || "Channel"} — ${conn.handle || "#" + conn.id}`);
      const sub = el("div", "meta-text", `Provider: ${conn.provider || "oauth2"} · Status: ${conn.status || "connected"}`);
      main.append(title, sub);

      const report = scopeCheckByConnId.get(conn.id);
      if (report) {
        const scopesWrap = el("div", "oa-scope-list");
        for (const sc of report.granted_scopes || []) {
          const pill = el("span", "oa-scope-pill", sc);
          pill.dataset.state = "ok";
          scopesWrap.appendChild(pill);
        }
        for (const sc of report.missing_scopes || []) {
          const pill = el("span", "oa-scope-pill", "Missing: " + sc);
          pill.dataset.state = "missing";
          scopesWrap.appendChild(pill);
        }
        main.appendChild(scopesWrap);
        const note = el(
          "p",
          "dc-status-msg",
          report.needs_reconnect
            ? `Missing ${(report.missing_scopes || []).length} scope(s) — reconnect with incremental consent.`
            : "All required OAuth scopes are granted."
        );
        note.dataset.state = report.needs_reconnect ? "err" : "ok";
        main.appendChild(note);
      }

      const migFb = migrateFeedbackByConnId.get(conn.id);
      if (migFb) {
        const fb = el("p", "dc-status-msg", migFb.text);
        fb.dataset.state = migFb.state;
        main.appendChild(fb);
      }

      const acts = el("div", "dc-actions");
      const checkBtn = el("button", "ghost small", "Check scopes");
      checkBtn.type = "button";
      checkBtn.addEventListener("click", async () => {
        checkBtn.disabled = true;
        try {
          const res = await hooks.beFetch("/api/connections/" + encodeURIComponent(String(conn.id)) + "/scope-check");
          scopeCheckByConnId.set(conn.id, res);
          renderOAuthConnectPanel();
        } catch (err) {
          migrateFeedbackByConnId.set(conn.id, { state: "err", text: err?.message || "Scope check failed." });
          renderOAuthConnectPanel();
        } finally {
          if (checkBtn.isConnected) checkBtn.disabled = false;
        }
      });

      const refreshBtn = el("button", "ghost small", "Refresh token");
      refreshBtn.type = "button";
      refreshBtn.disabled = !canManage;
      refreshBtn.addEventListener("click", async () => {
        refreshBtn.disabled = true;
        try {
          const res = await hooks.beFetch("/api/connections/" + encodeURIComponent(String(conn.id)) + "/refresh", {
            method: "POST",
            body: "{}",
          });
          migrateFeedbackByConnId.set(conn.id, { state: res?.ok ? "ok" : "err", text: res?.message || (res?.ok ? "Token refreshed." : "Refresh did not complete.") });
          renderOAuthConnectPanel();
          await hooks.reloadConnections?.();
        } catch (err) {
          migrateFeedbackByConnId.set(conn.id, { state: "err", text: err?.message || "Token refresh failed." });
          renderOAuthConnectPanel();
        } finally {
          if (refreshBtn.isConnected) refreshBtn.disabled = !canManage;
        }
      });

      const migSel = el("select");
      migSel.setAttribute("aria-label", `Target provider for ${conn.handle || conn.platform}`);
      migSel.appendChild(new Option("Migrate provider...", ""));
      for (const t of MIGRATION_TARGETS) {
        migSel.appendChild(new Option(t.label, t.id));
      }

      const migBtn = el("button", "ghost small", "Migrate");
      migBtn.type = "button";
      migBtn.disabled = !canManage;
      migBtn.addEventListener("click", async () => {
        if (!migSel.value) {
          hooks.toast?.("Choose a target provider first.");
          migSel.focus();
          return;
        }
        migBtn.disabled = true;
        try {
          const res = await hooks.beFetch("/api/connections/" + encodeURIComponent(String(conn.id)) + "/migrate", {
            method: "POST",
            body: JSON.stringify({ target_provider: migSel.value, mark_reconnect_if_scopes_missing: true }),
          });
          migrateFeedbackByConnId.set(conn.id, {
            state: "ok",
            text: `Migrated in place to ${providerDisplayName(res?.provider || migSel.value)} (connection #${conn.id} preserved).`,
          });
          await hooks.reloadConnections?.();
          renderOAuthConnectPanel();
        } catch (err) {
          migrateFeedbackByConnId.set(conn.id, { state: "err", text: err?.message || "Migration failed." });
          renderOAuthConnectPanel();
        } finally {
          if (migBtn.isConnected) migBtn.disabled = !canManage;
        }
      });

      if (conn.platform === "Instagram" && ["instagram","instagram-standalone"].includes(conn.provider)) {
        const provider=conn.provider;
        const linked=provider==="instagram";
        const reconnect=el("button","ghost small",linked?"Reconnect linked Instagram":"Reconnect Instagram Login");
        reconnect.type="button";
        reconnect.disabled=!canManage;
        reconnect.addEventListener("click",async()=>{
          if (!canManageConnections() || !activeWorkspaceId()) return;
          reconnect.disabled=true;
          try {
            const consent=linked && String(conn.scopes||"").split(/[ ,]+/).includes("instagram_manage_messages");
            const scopes=!linked ? String(conn.scopes||"").split(/[ ,]+/).filter(scope=>/^instagram_business_[a-z_]+$/.test(scope)) : [];
            const response=await hooks.beFetch("/api/oauth/connect/"+provider+"/start",{
              method:"POST",
              body:JSON.stringify({workspace_id:activeWorkspaceId(),reconnect_connection_id:conn.id,
                ...facebookManagerReturnUrl(provider),...(consent?{instagram_messenger:true}:{}),...(scopes.length?{scopes}:{})}),
            });
            const url=safeExternalHttpUrl(response?.authorization_url||"");
            if (!url) throw Error("The server did not return an authorization link.");
            pendingOAuthStart={provider,authorization_url:url,state:response?.state||""};
            focusOAuthPanel(provider);
            window.open(url,"_blank","noopener,noreferrer");
          } catch(err) {
            hooks.toast?.(err?.message||"Could not start Instagram reconnection.");
          } finally {
            if (reconnect.isConnected) reconnect.disabled=!canManageConnections();
          }
        });
        acts.append(checkBtn,reconnect,migSel,migBtn);
      } else {
        acts.append(checkBtn, refreshBtn, migSel, migBtn);
      }
      main.appendChild(acts);
      row.appendChild(main);
      list.appendChild(row);
    }
    wrap.appendChild(list);
    return wrap;
  }

  // ---------- Phase 4: Plugs (@Plug / @PostPlug) & Comment-to-DM Tab in #s-campaigns ----------

  let plugsTabActive = false;
  let plugRules = [];
  let plugExecutions = [];
  let dmAutomations = [];
  let dmAutomationConnections = [];
  let dmCanEnable = false;
  let dmWorkspace = null;
  let plugsLoadSeq = 0;
  let dmOptOuts = [];
  let dmRunsByAutoId = new Map();
  let plugsObserver = null;

  function setPlugsCampaignTabActive(activate) {
    const sec = document.getElementById("s-campaigns");
    if (!sec) return;
    plugsTabActive = Boolean(activate);

    if (plugsTabActive) {
      for (const pid of ["camp-pane-ads", "camp-pane-aidm", "camp-pane-mcp", "au-pane-rss", "au-pane-webhooks", "au-pane-shortlinks", "copilot-camp-pane"]) {
        const p = document.getElementById(pid);
        if (p) p.hidden = true;
      }
      sec.querySelectorAll("[data-camp-tab], [data-au-camp-tab], [data-copilot-camp-tab]").forEach((b) => {
        b.setAttribute("aria-selected", "false");
        b.tabIndex = -1;
      });
      window.OmniAutomationsUI?.selectAutomationTab?.("");
    }

    const tabBtn = document.getElementById("cc-camp-tab-plugs");
    const pane = document.getElementById("cc-camp-pane-plugs");
    if (tabBtn) {
      tabBtn.setAttribute("aria-selected", String(plugsTabActive));
      tabBtn.tabIndex = plugsTabActive ? 0 : -1;
    }
    if (pane) pane.hidden = !plugsTabActive;

    if (plugsTabActive) {
      renderPlugsAndDmPane();
      if (isSignedIn()) void loadPlugsAndAutomations();
    }
  }

  async function loadPlugsAndAutomations() {
    const seq = ++plugsLoadSeq;
    const startWorkspace = activeWorkspaceId();
    if (!isSignedIn() || !hooks?.beFetch) {
      plugRules = [];
      plugExecutions = [];
      dmAutomations = [];
      dmAutomationConnections = [];
      dmCanEnable = false;
      dmWorkspace = null;
      dmOptOuts = [];
      if (plugsTabActive) renderPlugsAndDmPane();
      return;
    }
    const qs = wsQueryString();
    const [pRes, eRes, aRes, oRes] = await Promise.allSettled([
      hooks.beFetch("/api/plugs" + qs),
      hooks.beFetch("/api/plugs/executions" + wsQueryString({ limit: 15 })),
      hooks.beFetch("/api/automations" + qs),
      hooks.beFetch("/api/automations/opt-outs" + qs),
    ]);
    if (seq !== plugsLoadSeq || startWorkspace !== activeWorkspaceId() || !isSignedIn()) return;
    plugRules = pRes.status === "fulfilled" && Array.isArray(pRes.value?.plugs) ? pRes.value.plugs : [];
    plugExecutions = eRes.status === "fulfilled" && Array.isArray(eRes.value?.executions) ? eRes.value.executions : [];
    const data = aRes.status === "fulfilled" ? aRes.value : null;
    const dataMatches = data && Number(data.workspace_id) > 0
      && (!startWorkspace || Number(startWorkspace) === Number(data.workspace_id));
    dmWorkspace = dataMatches ? Number(data.workspace_id) : null;
    dmAutomations = dataMatches && Array.isArray(data.automations) ? data.automations : [];
    dmAutomationConnections = dataMatches && Array.isArray(data.connections) ? data.connections : [];
    dmCanEnable = Boolean(dataMatches && data.can_enable === true);
    dmOptOuts = oRes.status === "fulfilled" && Array.isArray(oRes.value?.opt_outs) ? oRes.value.opt_outs : [];
    if (plugsTabActive) renderPlugsAndDmPane();
  }

  function renderPlugsAndDmPane() {
    const pane = document.getElementById("cc-camp-pane-plugs");
    if (!pane) return;
    if (!isSignedIn()) {
      const notice = el("div", "dc-notice");
      notice.setAttribute("role", "status");
      const msg = el("span", "", "Sign in to your OmniSocial server in Settings to configure Engagement Plugs (@Plug / @PostPlug) and Meta Comment-to-DM automations.");
      const btn = el("button", "btn small", "Sign in in Settings");
      btn.type = "button";
      btn.addEventListener("click", () => hooks?.openSettings?.(true));
      notice.append(msg, btn);
      pane.replaceChildren(notice);
      return;
    }

    const frag = document.createDocumentFragment();
    const grid = el("div", "pl-grid");

    // Card 1: Engagement Plugs (@Plug & @PostPlug)
    const plugsCard = el("div", "mod-card au-auto-card");
    const pHead = el("div", "mod-card-head");
    const pTitleWrap = el("div");
    pTitleWrap.append(
      el("h2", "", "Engagement Plugs (@Plug & @PostPlug)"),
      el("p", "hintline", "Auto-reply with a CTA when posts cross engagement thresholds or schedule staggered cross-account boosts with deduplication.")
    );
    const pRefBtn = el("button", "ghost small", "Refresh");
    pRefBtn.type = "button";
    pRefBtn.addEventListener("click", () => void loadPlugsAndAutomations());
    pHead.append(pTitleWrap, pRefBtn);
    plugsCard.appendChild(pHead);

    const pForm = el("form", "ah-form");
    pForm.noValidate = true;
    const pFields = el("div", "cr-grid-2");

    const pnWrap = el("div", "field");
    const pnLbl = el("label", "flabel", "Rule name");
    pnLbl.htmlFor = "pl-name";
    const pnInp = el("input");
    pnInp.id = "pl-name";
    pnInp.maxLength = 120;
    pnInp.placeholder = "e.g. Newsletter CTA on 25+ likes";
    pnWrap.append(pnLbl, pnInp);

    const ptWrap = el("div", "field");
    const ptLbl = el("label", "flabel", "Plug mode");
    ptLbl.htmlFor = "pl-type";
    const ptSel = el("select");
    ptSel.id = "pl-type";
    ptSel.appendChild(new Option("Auto-Plug (CTA reply on threshold)", "auto_plug"));
    ptSel.appendChild(new Option("Auto-Repost (repost on threshold)", "auto_repost"));
    ptSel.appendChild(new Option("Post-Plug (staggered cross-account boost)", "post_plug"));
    ptWrap.append(ptLbl, ptSel);

    const ppWrap = el("div", "field");
    const ppLbl = el("label", "flabel", "Platform (optional)");
    ppLbl.htmlFor = "pl-platform";
    const ppSel = el("select");
    ppSel.id = "pl-platform";
    ppSel.appendChild(new Option("All connected platforms", ""));
    for (const ch of catalog) {
      ppSel.appendChild(new Option(ch.label, ch.label));
    }
    ppWrap.append(ppLbl, ppSel);

    const plLikesWrap = el("div", "field");
    const plLikesLbl = el("label", "flabel", "Min likes threshold");
    plLikesLbl.htmlFor = "pl-likes";
    const plLikesInp = el("input");
    plLikesInp.id = "pl-likes";
    plLikesInp.type = "number";
    plLikesInp.min = "0";
    plLikesInp.value = "25";
    plLikesWrap.append(plLikesLbl, plLikesInp);

    pFields.append(pnWrap, ptWrap, ppWrap, plLikesWrap);

    const prWrap = el("div", "field");
    const prLbl = el("label", "flabel", "CTA reply text (for Auto-Plug / comment)");
    prLbl.htmlFor = "pl-reply";
    const prTa = el("textarea");
    prTa.id = "pl-reply";
    prTa.rows = 2;
    prTa.placeholder = "Grab the full guide here: https://example.com";
    prWrap.append(prLbl, prTa);

    const pErr = el("p", "field-error");
    pErr.setAttribute("role", "alert");
    const pSave = el("button", "btn small", "Create plug rule");
    pSave.type = "submit";

    pForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      pErr.textContent = "";
      const name = pnInp.value.trim();
      if (!name) {
        pErr.textContent = "Rule name is required.";
        pnInp.focus();
        return;
      }
      const plugType = ptSel.value;
      const actionType = plugType === "auto_plug" ? "reply" : "repost";
      if (plugType === "auto_plug" && !prTa.value.trim()) {
        pErr.textContent = "Enter CTA reply text for Auto-Plug rules.";
        prTa.focus();
        return;
      }
      pSave.disabled = true;
      try {
        const wsId = activeWorkspaceId();
        await hooks.beFetch("/api/plugs", {
          method: "POST",
          body: JSON.stringify({
            ...(wsId ? { workspace_id: wsId } : {}),
            name,
            plug_type: plugType,
            action_type: actionType,
            platform: ppSel.value || "",
            min_likes: Math.max(0, Number(plLikesInp.value) || 0),
            reply_text: prTa.value.trim(),
            enabled: true,
          }),
        });
        pnInp.value = "";
        prTa.value = "";
        hooks.toast?.("Engagement plug rule saved.");
        await loadPlugsAndAutomations();
      } catch (err) {
        pErr.textContent = err?.message || "Could not create plug rule.";
      } finally {
        if (pSave.isConnected) pSave.disabled = false;
      }
    });

    pForm.append(pFields, prWrap, pErr, pSave);
    plugsCard.appendChild(pForm);

    if (!plugRules.length) {
      plugsCard.appendChild(el("p", "meta-text", "No engagement plug rules configured yet."));
    } else {
      const pList = el("div", "list");
      for (const rule of plugRules) {
        const row = el("div", "item");
        const main = el("div", "main");
        main.appendChild(el("div", "title", `${rule.name} (${rule.plug_type})`));
        main.appendChild(
          el("div", "meta-text", `${rule.platform || "All platforms"} · Min likes: ${rule.min_likes || 0} · ${rule.enabled ? "Active" : "Paused"}`)
        );
        const acts = el("div", "dc-actions");
        const togBtn = el("button", "ghost small", rule.enabled ? "Pause" : "Enable");
        togBtn.type = "button";
        togBtn.addEventListener("click", async () => {
          togBtn.disabled = true;
          try {
            await hooks.beFetch("/api/plugs/" + encodeURIComponent(String(rule.id)), {
              method: "PATCH",
              body: JSON.stringify({ enabled: !rule.enabled }),
            });
            await loadPlugsAndAutomations();
          } catch (err) {
            hooks.toast?.(err?.message || "Update failed.");
          } finally {
            if (togBtn.isConnected) togBtn.disabled = false;
          }
        });
        const delBtn = el("button", "ghost small danger-text", "Delete");
        delBtn.type = "button";
        delBtn.addEventListener("click", async () => {
          delBtn.disabled = true;
          try {
            await hooks.beFetch("/api/plugs/" + encodeURIComponent(String(rule.id)), { method: "DELETE" });
            await loadPlugsAndAutomations();
          } catch (err) {
            hooks.toast?.(err?.message || "Delete failed.");
          } finally {
            if (delBtn.isConnected) delBtn.disabled = false;
          }
        });
        acts.append(togBtn, delBtn);
        row.append(main, acts);
        pList.appendChild(row);
      }
      plugsCard.appendChild(pList);
    }

    if (plugExecutions.length) {
      const exDet = el("details", "au-delivery-details");
      exDet.appendChild(el("summary", "", `Recent plug executions (${plugExecutions.length})`));
      const exList = el("div", "list");
      for (const ex of plugExecutions.slice(0, 8)) {
        const item = el("div", "item");
        item.appendChild(el("span", "meta-text", `${ex.action_type || "plug"} · ${ex.status || "queued"} · ${formatShortDate(ex.created_at)}`));
        exList.appendChild(item);
      }
      exDet.appendChild(exList);
      plugsCard.appendChild(exDet);
    }
    grid.appendChild(plugsCard);

    // Card 2: Comment-to-DM Automations & Opt-Outs (PZ-055)
    const dmCard = el("div", "mod-card au-auto-card");
    dmCard.append(
      el("h2", "", "Comment-to-DM automations"),
      el("p", "hintline", "Save rules without sending anything. An owner or admin can enable replies for one eligible Instagram or Facebook Page account. A configured Meta webhook and running worker are required; Enabled does not mean delivered. STOP always opts a sender out.")
    );

    const aForm = el("form", "ah-form");
    aForm.noValidate = true;
    const aFields = el("div", "cr-grid-2");

    const anWrap = el("div", "field");
    const anLbl = el("label", "flabel", "Automation name");
    anLbl.htmlFor = "dm-auto-name";
    const anInp = el("input");
    anInp.id = "dm-auto-name";
    anInp.maxLength = 120;
    anInp.placeholder = "e.g. Send template link on GUIDE";
    anWrap.append(anLbl, anInp);

    const apWrap = el("div", "field");
    const apLbl = el("label", "flabel", "Platform");
    apLbl.htmlFor = "dm-auto-plat";
    const apSel = el("select");
    apSel.id = "dm-auto-plat";
    apSel.appendChild(new Option("Instagram", "Instagram"));
    apSel.appendChild(new Option("Facebook Page", "Facebook Page"));
    apWrap.append(apLbl, apSel);

    const amWrap = el("div", "field");
    const amLbl = el("label", "flabel", "Comment match type");
    amLbl.htmlFor = "dm-auto-match";
    const amSel = el("select");
    amSel.id = "dm-auto-match";
    amSel.appendChild(new Option("Keyword contains", "keyword_contains"));
    amSel.appendChild(new Option("Keyword exact", "keyword_exact"));
    amSel.appendChild(new Option("Any comment", "any_comment"));
    amWrap.append(amLbl, amSel);

    const akWrap = el("div", "field");
    const akLbl = el("label", "flabel", "Trigger keywords (comma-separated)");
    akLbl.htmlFor = "dm-auto-kw";
    const akInp = el("input");
    akInp.id = "dm-auto-kw";
    akInp.placeholder = "guide, link, template";
    akWrap.append(akLbl, akInp);

    aFields.append(anWrap, apWrap, amWrap, akWrap);

    const dmWrap = el("div", "field");
    const dmLbl = el("label", "flabel", "DM message template");
    dmLbl.htmlFor = "dm-auto-msg";
    const dmTa = el("textarea");
    dmTa.id = "dm-auto-msg";
    dmTa.rows = 2;
    dmTa.placeholder = "Here is the guide you asked for! Reply STOP anytime to opt out.";
    dmWrap.append(dmLbl, dmTa);

    const pubWrap = el("div", "field");
    const pubLbl = el("label", "flabel", "Optional public reply template");
    pubLbl.htmlFor = "dm-auto-pub";
    const pubInp = el("input");
    pubInp.id = "dm-auto-pub";
    pubInp.placeholder = "Just sent it to your inbox!";
    pubWrap.append(pubLbl, pubInp);

    const aErr = el("p", "field-error");
    aErr.setAttribute("role", "alert");
    const aSave = el("button", "btn small", "Save paused rule");
    aSave.type = "submit";

    aForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      aErr.textContent = "";
      const name = anInp.value.trim();
      const keywords = akInp.value.split(",").map((s) => s.trim()).filter(Boolean);
      const dmText = dmTa.value.trim();
      const pubText = pubInp.value.trim();
      if (!name) {
        aErr.textContent = "Automation name is required.";
        anInp.focus();
        return;
      }
      if (amSel.value !== "any_comment" && !keywords.length) {
        aErr.textContent = "Add at least one trigger keyword.";
        akInp.focus();
        return;
      }
      if (!dmText && !pubText) {
        aErr.textContent = "Provide a DM message template or a public reply template.";
        dmTa.focus();
        return;
      }
      aSave.disabled = true;
      try {
        const wsId = activeWorkspaceId() || dmWorkspace;
        if (!wsId || Number(wsId) !== dmWorkspace) throw new Error("Choose a workspace and reload its rules before saving.");
        await hooks.beFetch("/api/automations", {
          method: "POST",
          body: JSON.stringify({
            ...(wsId ? { workspace_id: wsId } : {}),
            name,
            platform: apSel.value,
            match_type: amSel.value,
            keywords,
            send_dm: Boolean(dmText),
            dm_templates: dmText ? [dmText] : [],
            send_public_reply: Boolean(pubText),
            public_reply_templates: pubText ? [pubText] : [],
            pacing_seconds: 5,
            enabled: false,
          }),
        });
        anInp.value = "";
        akInp.value = "";
        dmTa.value = "";
        pubInp.value = "";
        hooks.toast?.("Rule saved paused. No messages will be sent.");
        await loadPlugsAndAutomations();
      } catch (err) {
        aErr.textContent = err?.message || "Could not create automation.";
      } finally {
        if (aSave.isConnected) aSave.disabled = false;
      }
    });

    aForm.append(aFields, dmWrap, pubWrap, aErr, aSave);
    dmCard.appendChild(aForm);

    if (!dmAutomations.length) {
      dmCard.appendChild(el("p", "meta-text", "No Comment-to-DM automations configured yet."));
    } else {
      const aList = el("div", "list");
      for (const auto of dmAutomations) {
        const row = el("div", "item");
        const main = el("div", "main");
        main.appendChild(el("div", "title", `${auto.name} (${auto.platform})`));
        const kws = Array.isArray(auto.keywords) && auto.keywords.length ? auto.keywords.join(", ") : auto.match_type;
        const state = !auto.enabled ? "Paused" : auto.connection_ready ? "Enabled" : "Blocked · account setup required";
        main.appendChild(el("div", "meta-text", "Match: " + kws + " · Pacing: " + (auto.pacing_seconds || 5) + "s · " + state));
        const runs = dmRunsByAutoId.get(auto.id);
        if (runs) {
          main.appendChild(el("p", "meta-text", `Recent runs: ${runs.length}`));
        }
        const acts = el("div", "dc-actions");
        const runsBtn = el("button", "ghost small", "Runs");
        runsBtn.type = "button";
        runsBtn.addEventListener("click", async () => {
          runsBtn.disabled = true;
          try {
            const res = await hooks.beFetch("/api/automations/" + encodeURIComponent(String(auto.id)) + "/runs?limit=10");
            dmRunsByAutoId.set(auto.id, Array.isArray(res?.runs) ? res.runs : []);
            renderPlugsAndDmPane();
          } catch (err) {
            hooks.toast?.(err?.message || "Could not load runs.");
          } finally {
            if (runsBtn.isConnected) runsBtn.disabled = false;
          }
        });
        const wsId = dmWorkspace;
        const allowedAccounts = dmAutomationConnections.filter((c) =>
          c.platform === auto.platform && c.can_reply && (!auto.send_dm || c.can_dm));
        const accountPicker = el("select");
        accountPicker.setAttribute("aria-label", "Meta account for " + auto.name);
        accountPicker.appendChild(new Option("Choose an account", ""));
        for (const c of allowedAccounts) accountPicker.appendChild(new Option(c.label || ("Account " + c.id), String(c.id)));
        const togBtn = el("button", "ghost small", auto.enabled ? "Pause" : "Enable");
        togBtn.type = "button";
        togBtn.disabled = !auto.enabled;
        accountPicker.addEventListener("change", () => { togBtn.disabled = !accountPicker.value; });
        if (!auto.enabled) {
          if (dmCanEnable && allowedAccounts.length) main.appendChild(accountPicker);
          else main.appendChild(el("p", "meta-text", dmCanEnable
            ? "No eligible account. Connect the account with the required comment and message permissions in Connections."
            : "An owner or admin can enable this rule."));
        }
        togBtn.addEventListener("click", async () => {
          const isCurrentWorkspace = () => togBtn.isConnected && dmWorkspace === wsId
            && Number(activeWorkspaceId() || wsId) === wsId;
          if (!isCurrentWorkspace()) return;
          const chosen = allowedAccounts.find(c => String(c.id) === accountPicker.value);
          if (!auto.enabled && (!dmCanEnable || !chosen)) return;
          togBtn.disabled = true;
          accountPicker.disabled = true;
          try {
            if (!auto.enabled) {
              if (!hooks.askConfirm || !(await hooks.askConfirm("Enable this rule for " + (chosen.label || ("account " + chosen.id))
                + "? Matching new comments can receive automated replies.", { safeDefault: true, okLabel: "Enable rule" }))) return;
              if (!isCurrentWorkspace()) return;
            }
            await hooks.beFetch("/api/automations/" + encodeURIComponent(String(auto.id)), {
              method: "PATCH",
              body: JSON.stringify({ enabled: !auto.enabled, ...(chosen ? { connection_id: chosen.id } : {}) }),
            });
            await loadPlugsAndAutomations();
          } catch (err) {
            hooks.toast?.(err?.message || "Update failed.");
          } finally {
            if (togBtn.isConnected) {
              togBtn.disabled = !auto.enabled && !accountPicker.value;
              accountPicker.disabled = false;
            }
          }
        });
        const delBtn = el("button", "ghost small danger-text", "Delete");
        delBtn.type = "button";
        delBtn.addEventListener("click", async () => {
          delBtn.disabled = true;
          try {
            await hooks.beFetch("/api/automations/" + encodeURIComponent(String(auto.id)), { method: "DELETE" });
            await loadPlugsAndAutomations();
          } catch (err) {
            hooks.toast?.(err?.message || "Delete failed.");
          } finally {
            if (delBtn.isConnected) delBtn.disabled = false;
          }
        });
        acts.appendChild(runsBtn);
        if (auto.enabled || (dmCanEnable && allowedAccounts.length)) acts.appendChild(togBtn);
        acts.appendChild(delBtn);
        row.append(main, acts);
        aList.appendChild(row);
      }
      dmCard.appendChild(aList);
    }

    // Opt-Out Registry
    const optDet = el("details", "au-delivery-details");
    optDet.appendChild(el("summary", "", `STOP / Opt-Out Registry (${dmOptOuts.length})`));
    const optForm = el("form", "cr-inline-combo mt2");
    const optInp = el("input");
    optInp.type = "text";
    optInp.placeholder = "Add sender handle or ID to opt-out list";
    optInp.setAttribute("aria-label", "Sender handle or ID to opt out");
    const optBtn = el("button", "ghost small", "Add opt-out");
    optBtn.type = "submit";
    optForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const val = optInp.value.trim();
      if (!val) return;
      optBtn.disabled = true;
      try {
        const wsId = activeWorkspaceId();
        await hooks.beFetch("/api/automations/opt-outs", {
          method: "POST",
          body: JSON.stringify({
            ...(wsId ? { workspace_id: wsId } : {}),
            platform: "all",
            sender_id: val,
            sender_handle: val,
            reason: "manual_opt_out",
          }),
        });
        optInp.value = "";
        hooks.toast?.("Opt-out recorded.");
        await loadPlugsAndAutomations();
      } catch (err) {
        hooks.toast?.(err?.message || "Could not record opt-out.");
      } finally {
        if (optBtn.isConnected) optBtn.disabled = false;
      }
    });
    optForm.append(optInp, optBtn);
    optDet.appendChild(optForm);

    if (dmOptOuts.length) {
      const oList = el("div", "list mt2");
      for (const oo of dmOptOuts.slice(0, 10)) {
        const item = el("div", "item");
        item.appendChild(el("span", "meta-text", `${oo.sender_label_redacted || oo.id} (${oo.platform || "all"}) · ${oo.reason || "opt_out"}`));
        const rm = el("button", "ghost small danger-text", "Remove");
        rm.type = "button";
        rm.addEventListener("click", async () => {
          try {
            await hooks.beFetch("/api/automations/opt-outs/" + encodeURIComponent(String(oo.id)), { method: "DELETE" });
            await loadPlugsAndAutomations();
          } catch (err) {
            hooks.toast?.(err?.message || "Could not remove opt-out.");
          }
        });
        item.appendChild(rm);
        oList.appendChild(item);
      }
      optDet.appendChild(oList);
    }
    dmCard.appendChild(optDet);
    grid.appendChild(dmCard);

    frag.appendChild(grid);
    pane.replaceChildren(frag);
  }

  function ensurePlugsCampaignTab() {
    const sec = document.getElementById("s-campaigns");
    const mountedRoot = document.getElementById("camp-mounted");
    const tablist = mountedRoot?.querySelector('.mod-tabs[role="tablist"]');
    if (!sec || !mountedRoot || !tablist) return;

    if (!document.getElementById("cc-camp-tab-plugs")) {
      const tabBtn = el("button", "", "Plugs & Comment-to-DM");
      tabBtn.type = "button";
      tabBtn.id = "cc-camp-tab-plugs";
      tabBtn.setAttribute("role", "tab");
      tabBtn.setAttribute("aria-controls", "cc-camp-pane-plugs");
      tabBtn.dataset.ccCampTab = "plugs";
      tabBtn.setAttribute("aria-selected", String(plugsTabActive));
      tabBtn.tabIndex = plugsTabActive ? 0 : -1;
      tabBtn.addEventListener("click", () => setPlugsCampaignTabActive(true));
      tablist.appendChild(tabBtn);

      const pane = el("div", "pl-pane");
      pane.id = "cc-camp-pane-plugs";
      pane.setAttribute("role", "tabpanel");
      pane.setAttribute("aria-labelledby", "cc-camp-tab-plugs");
      pane.hidden = !plugsTabActive;
      mountedRoot.appendChild(pane);

      if (sec.dataset.ccPlugsTabsBound !== "1") {
        sec.dataset.ccPlugsTabsBound = "1";
        sec.addEventListener(
          "click",
          (e) => {
            const other = e.target instanceof Element
              ? e.target.closest("[data-camp-tab], [data-au-camp-tab], [data-copilot-camp-tab]")
              : null;
            if (other && plugsTabActive) setPlugsCampaignTabActive(false);
          },
          true
        );
      }
    }
  }

  // ---------- Phase 4: Live Analytics & GitHub Stars Panel in #s-analytics ----------

  let liveAnalyticsPeriod = 30; // 7 | 30 | 90
  let liveChannelSummary = null;
  let liveAnalyticsLoading = false;
  let liveAnalyticsError = "";
  let liveAnalyticsScope = null;
  let liveAnalyticsRequest = 0;
  let liveAnalyticsSync = null;
  let liveAnalyticsSyncChoice = null;
  let githubRepos = [];
  let githubTrendById = new Map();

  function ensureLiveAnalyticsPanel() {
    let panel = document.getElementById("live-analytics-panel");
    if (panel) return panel;
    const section = document.getElementById("s-analytics");
    if (!section) return null;
    panel = el("section", "panel la-panel");
    panel.id = "live-analytics-panel";
    panel.setAttribute("aria-labelledby", "la-panel-title");
    section.appendChild(panel);
    return panel;
  }

  function formatHonestNumber(val) {
    if (val === null || val === undefined || Number.isNaN(Number(val))) return "—";
    return Number(val).toLocaleString("en");
  }

  function formatHonestDelta(metricObj) {
    if (!metricObj || metricObj.delta === null || metricObj.delta === undefined) return { text: "No prior period", dir: "flat" };
    const d = Number(metricObj.delta);
    const sign = d > 0 ? "+" : "";
    const pct = metricObj.deltaPct !== null && metricObj.deltaPct !== undefined ? ` (${sign}${metricObj.deltaPct}%)` : "";
    return {
      text: `${sign}${d.toLocaleString("en")}${pct}`,
      dir: d > 0 ? "up" : d < 0 ? "down" : "flat",
    };
  }

  function analyticsScope() {
    const server = hooks?.getBackend?.();
    const workspace = Number(activeWorkspaceId());
    return Number.isSafeInteger(workspace) && workspace > 0 && server?.url && server?.token
      ? { workspace, url:server.url, token:server.token } : null;
  }

  function sameAnalyticsScope(a, b) {
    return a === b || Boolean(a && b && a.workspace === b.workspace && a.url === b.url && a.token === b.token);
  }

  function resetLiveAnalyticsScope(scope) {
    if (sameAnalyticsScope(scope,liveAnalyticsScope)) return false;
    liveAnalyticsScope = scope;
    liveAnalyticsRequest++;
    liveChannelSummary = null;
    liveAnalyticsLoading = false;
    liveAnalyticsError = "";
    liveAnalyticsSync = null;
    liveAnalyticsSyncChoice = null;
    githubRepos = [];
    githubTrendById.clear();
    return true;
  }

  function onAnalyticsContextChanged() {
    if (resetLiveAnalyticsScope(analyticsScope())) renderLiveAnalyticsPanel();
  }

  async function loadLiveAnalyticsAndGithub() {
    const scope = analyticsScope();
    resetLiveAnalyticsScope(scope);
    if (!scope || !hooks?.beFetch) {
      renderLiveAnalyticsPanel();
      return;
    }
    const request = ++liveAnalyticsRequest;
    const period = liveAnalyticsPeriod;
    const params = new URLSearchParams({workspace_id:String(scope.workspace),period:String(period)});
    liveAnalyticsLoading = true;
    liveAnalyticsError = "";
    renderLiveAnalyticsPanel();
    const [chRes, ghRes] = await Promise.allSettled([
      hooks.beFetch("/api/analytics/live/channels?" + params, {quietRead:true}),
      hooks.beFetch("/api/analytics/github/repos?workspace_id=" + scope.workspace, {quietRead:true}),
    ]);
    if (request !== liveAnalyticsRequest || !sameAnalyticsScope(scope, analyticsScope())) return;
    liveAnalyticsLoading = false;
    if (chRes.status === "fulfilled" && chRes.value?.workspace_id === scope.workspace && chRes.value?.period === period) {
      liveChannelSummary = chRes.value;
    } else {
      liveChannelSummary = null;
      liveAnalyticsError = "Could not load channel analytics for this workspace. Choose Reload saved workspace metrics to try again.";
    }
    githubRepos = ghRes.status === "fulfilled" && ghRes.value?.workspace_id === scope.workspace && Array.isArray(ghRes.value.repos)
      ? ghRes.value.repos : [];
    renderLiveAnalyticsPanel();
  }

  const GROWTH_CSV_METRICS = ["followers","impressions","reach","engagements","profile_views","clicks","posts_count"];
  const analyticsSyncChannels = scope => (hooks?.getConnections?.() || []).filter(c => c
    && c.workspace_id === scope.workspace && c.status === "connected" && !c.disabled
    && Number.isSafeInteger(c.id) && c.id > 0);
  const analyticsSyncChoice = c => JSON.stringify([c.id,c.platform,c.handle,c.provider,c.connected_at]);
  function workspaceCsvData(summary, scope, period) {
    if (!scope || summary?.workspace_id !== scope.workspace || summary.period !== period
        || !Array.isArray(summary.channelSplits)) return null;
    const {currentStart:from, currentEnd:to} = summary.range || {};
    if (![from,to].every(value => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value))) return null;
    const rows = summary.channelSplits.filter(row => row?.synced === true && Number.isSafeInteger(row.snapshot_count)
      && row.snapshot_count > 0 && GROWTH_CSV_METRICS.some(key => Number.isFinite(row.metrics?.[key]?.current)));
    if (!rows.length || rows.length > 1000) return null;
    const quote = value => {
      if (typeof value === "number") return Number.isFinite(value) ? String(value) : "";
      if (typeof value !== "string" || !value) return "";
      const clean = value.replace(/[\u0000-\u001f\u007f-\u009f]/g, " ").slice(0, 180);
      const safe = /^\s*[=+\-@]/u.test(clean) ? "'" + clean : clean;
      return '"' + safe.replaceAll('"', '""') + '"';
    };
    const lines = [["workspace_id","period_start_utc","period_end_utc","platform","account_handle","source_scope",
      "snapshots",...GROWTH_CSV_METRICS].join(",")];
    for (const row of rows) {
      lines.push([scope.workspace,from,to,row.platform,row.account_handle,"saved_workspace_channel",row.snapshot_count,
        ...GROWTH_CSV_METRICS.map(key => row.metrics?.[key]?.current)].map(quote).join(","));
    }
    return { file: `omnisocial-workspace-${scope.workspace}-${from}-to-${to}.csv`, text: "\uFEFF" + lines.join("\r\n") + "\r\n" };
  }

  function renderLiveAnalyticsPanel() {
    const panel = ensureLiveAnalyticsPanel();
    if (!panel) return;
    const scope = analyticsScope();
    resetLiveAnalyticsScope(scope);
    const exportPeriod = liveAnalyticsPeriod;
    // Values, deltas and CSV must describe the same exact report during a range change.
    const report = scope && liveChannelSummary?.workspace_id === scope.workspace &&
      liveChannelSummary.period === exportPeriod ? liveChannelSummary : null;
    const frag = document.createDocumentFragment();

    const head = el("div", "dc-head");
    const titleWrap = el("div");
    const h2 = el("h2", "", "Workspace channel analytics");
    h2.id = "la-panel-title";
    const sub = el(
      "p",
      "sub",
      "Saved performance for this workspace. Load its latest records or sync one connected channel. Personal records stay separate."
    );
    titleWrap.append(h2, sub);

    const headActs = el("div", "dc-actions");
    for (const days of [7, 30, 90]) {
      const chip = el("button", "chipbtn", `${days}d`);
      chip.type = "button";
      chip.setAttribute("aria-pressed", String(liveAnalyticsPeriod === days));
      chip.addEventListener("click", () => {
        liveAnalyticsPeriod = days;
        void loadLiveAnalyticsAndGithub();
      });
      headActs.appendChild(chip);
    }
    if (scope) {
      const refBtn = el("button", "ghost small", liveAnalyticsLoading ? "Loading..." : "Reload saved workspace metrics");
      refBtn.type = "button";
      refBtn.disabled = liveAnalyticsLoading;
      refBtn.addEventListener("click", () => void loadLiveAnalyticsAndGithub());
      headActs.appendChild(refBtn);
      const exportBtn = el("button", "ghost small", "Download workspace CSV");
      exportBtn.type = "button";
      exportBtn.disabled = liveAnalyticsLoading || !workspaceCsvData(report, scope, exportPeriod);
      exportBtn.addEventListener("click", () => {
        if (!sameAnalyticsScope(scope, analyticsScope()) || liveAnalyticsLoading
            || liveChannelSummary !== report || liveAnalyticsPeriod !== exportPeriod) return;
        const data = workspaceCsvData(report, scope, exportPeriod);
        if (!data) return;
        const url = URL.createObjectURL(new Blob([data.text], { type: "text/csv;charset=utf-8" }));
        const download = el("a");
        download.href = url;
        download.download = data.file;
        download.click();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
      });
      headActs.appendChild(exportBtn);
    }
    head.append(titleWrap, headActs);
    frag.appendChild(head);

    if (!isSignedIn()) {
      const notice = el("div", "dc-notice");
      notice.setAttribute("role", "status");
      const msg = el("span", "", "Sign in to your OmniSocial server in Settings to sync live OAuth channel analytics and track GitHub stars & forks.");
      const btn = el("button", "ghost small", "Sign in in Settings");
      btn.type = "button";
      btn.addEventListener("click", () => hooks?.openSettings?.(true));
      notice.append(msg, btn);
      frag.appendChild(notice);
      panel.replaceChildren(frag);
      return;
    }

    if (!scope) {
      frag.append(el("p","hintline","Select a workspace to load channel analytics."));
      panel.replaceChildren(frag);
      return;
    }

    if (liveAnalyticsError) {
      const err = el("p", "field-error", liveAnalyticsError);
      err.setAttribute("role", "alert");
      frag.appendChild(err);
    }

    if (liveAnalyticsLoading && !report) {
      const loading = el("p", "hintline", `Loading ${exportPeriod}-day workspace metrics…`);
      loading.setAttribute("role", "status");
      frag.appendChild(loading);
    }

    // A missing or different-range report cannot supply current values or deltas.
    const metrics = report?.metrics || {};
    const kpiDefs = [
      ["followers", "Followers"],
      ["impressions", "Impressions"],
      ["reach", "Reach"],
      ["engagements", "Engagements"],
      ["clicks", "Clicks (incl. shortlinks)"],
      ["profile_views", "Profile views"],
    ];
    const kpiGrid = el("div", "la-kpi-grid");
    for (const [key, label] of kpiDefs) {
      const box = el("div", "la-kpi");
      const mObj = metrics[key];
      box.appendChild(el("span", "la-kpi-lbl", label));
      box.appendChild(el("span", "la-kpi-val", report?.display?.[key] || formatHonestNumber(mObj?.current)));
      const deltaInfo = formatHonestDelta(mObj);
      const dEl = el("span", "la-delta", deltaInfo.text);
      dEl.dataset.dir = deltaInfo.dir;
      box.appendChild(dEl);
      kpiGrid.appendChild(box);
    }
    frag.appendChild(kpiGrid);

    // Taking a snapshot is distinct from reloading the saved workspace report.
    const syncConns = analyticsSyncChannels(scope);
    if (hooks?.canSyncAnalytics?.() && syncConns.length) {
      const syncRow = el("div", "cr-inline-combo");
      const syncSel = el("select");
      syncSel.setAttribute("aria-label", "Select connected channel to sync live metrics");
      syncSel.disabled = Boolean(liveAnalyticsSync);
      // Bind the choice to the active scope. A removed or replaced channel must not default
      // to the first remaining account after the panel is rebuilt.
      if (liveAnalyticsSyncChoice === null && syncConns.length === 1)
        liveAnalyticsSyncChoice = analyticsSyncChoice(syncConns[0]);
      const picked = syncConns.find(c => analyticsSyncChoice(c) === liveAnalyticsSyncChoice);
      if (syncConns.length > 1 || !picked) {
        const placeholder = new Option("Choose a channel", "");
        placeholder.disabled = true;
        syncSel.appendChild(placeholder);
      }
      for (const c of syncConns) {
        syncSel.appendChild(new Option(`${c.platform} (${c.handle || "#" + c.id})`, String(c.id)));
      }
      syncSel.value = picked ? String(picked.id) : "";
      const syncBtn = el("button", "ghost small", "Sync channel now");
      syncBtn.type = "button";
      syncBtn.disabled = !picked || Boolean(liveAnalyticsSync);
      syncSel.addEventListener("change", () => {
        if (liveAnalyticsSync || !sameAnalyticsScope(scope,analyticsScope())) return;
        const choice = syncConns.find(c => String(c.id) === syncSel.value);
        syncBtn.disabled = !choice;
        if (!choice) return;
        liveAnalyticsSyncChoice = analyticsSyncChoice(choice);
      });
      syncBtn.addEventListener("click", async () => {
        if (liveAnalyticsSync || !sameAnalyticsScope(scope,analyticsScope()) || !hooks?.canSyncAnalytics?.()) return;
        const id = Number(syncSel.value);
        const exact = analyticsSyncChannels(scope).find(c=>c.id === id && analyticsSyncChoice(c) === liveAnalyticsSyncChoice);
        if (!exact) { renderLiveAnalyticsPanel(); return; }
        const sync = { scope, id, period:liveAnalyticsPeriod };
        liveAnalyticsSync = sync;
        syncBtn.disabled = syncSel.disabled = true;
        const current = () => liveAnalyticsSync === sync && sameAnalyticsScope(scope,analyticsScope());
        try {
          const res = await hooks.beFetch("/api/analytics/live/channels/" + id + "/sync", {
            method:"POST", body:JSON.stringify({workspace_id:scope.workspace, period:sync.period}),
          });
          if (!current()) return;
          if (res?.workspace_id !== sync.scope.workspace || res.connection_id !== sync.id)
            throw Error("Sync did not confirm the selected workspace and channel.");
          if (res.synced === true && Number.isInteger(res.snapshots_saved) && res.snapshots_saved > 0) {
            hooks.toast?.(res.snapshots_saved === 1 ? "Saved one workspace analytics record."
              : "Saved " + res.snapshots_saved + " workspace analytics records.");
            await loadLiveAnalyticsAndGithub();
          } else {
            hooks.toast?.("No new workspace analytics records were confirmed.");
          }
        } catch (err) {
          if (current()) hooks.toast?.(err?.message || "Could not sync this workspace channel.");
        } finally {
          if (current()) { liveAnalyticsSync = null; renderLiveAnalyticsPanel(); }
        }
      });
      syncRow.append(syncSel, syncBtn);
      frag.appendChild(syncRow);
    }

    // GitHub Stars & Forks Tracker (PZ-108)
    const ghCard = el("div", "oa-card oa-card-muted");
    ghCard.append(
      el("h3", "dc-card-title", "GitHub Stars & Forks Tracker (PZ-108)"),
      el("p", "hintline", "Track open-source repository growth alongside social campaigns. Optional GitHub PATs are AES-256-GCM encrypted server-side and never written to browser storage.")
    );

    const ghForm = el("form", "ah-form");
    ghForm.noValidate = true;
    const ghFields = el("div", "cr-grid-2");

    const repoWrap = el("div", "field");
    const repoLbl = el("label", "flabel", "GitHub repository (owner/repo or HTTPS URL)");
    repoLbl.htmlFor = "la-gh-repo";
    const repoInp = el("input");
    repoInp.id = "la-gh-repo";
    repoInp.type = "text";
    repoInp.placeholder = "owner/repo or https://github.com/owner/repo";
    repoWrap.append(repoLbl, repoInp);

    const patWrap = el("div", "field");
    const patLbl = el("label", "flabel", "Optional GitHub PAT (higher API rate limit)");
    patLbl.htmlFor = "la-gh-pat";
    const patInp = el("input");
    patInp.id = "la-gh-pat";
    patInp.type = "password";
    patInp.autocomplete = "new-password";
    patInp.placeholder = "github_pat_... (optional)";
    patWrap.append(patLbl, patInp);

    ghFields.append(repoWrap, patWrap);

    const ghErr = el("p", "field-error");
    ghErr.setAttribute("role", "alert");
    const ghAddBtn = el("button", "btn small", "Track repository");
    ghAddBtn.type = "submit";

    ghForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      ghErr.textContent = "";
      const rawRepo = repoInp.value.trim();
      if (!rawRepo) {
        ghErr.textContent = "Enter a GitHub repository (e.g. owner/repo).";
        repoInp.focus();
        return;
      }
      ghAddBtn.disabled = true;
      try {
        const wsId = activeWorkspaceId();
        const isUrl = /^https?:\/\//i.test(rawRepo);
        const payload = {
          ...(wsId ? { workspace_id: wsId } : {}),
          ...(isUrl ? { url: rawRepo } : { full_name: rawRepo }),
          ...(patInp.value.trim() ? { pat: patInp.value.trim() } : {}),
          auto_sync: true,
        };
        await hooks.beFetch("/api/analytics/github/repos", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        // Immediately wipe PAT input from DOM.
        patInp.value = "";
        repoInp.value = "";
        hooks.toast?.("GitHub repository tracked.");
        await loadLiveAnalyticsAndGithub();
      } catch (err) {
        ghErr.textContent = err?.message || "Could not track repository.";
      } finally {
        if (ghAddBtn.isConnected) ghAddBtn.disabled = false;
      }
    });

    ghForm.append(ghFields, ghErr, ghAddBtn);
    ghCard.appendChild(ghForm);

    if (!githubRepos.length) {
      ghCard.appendChild(el("p", "meta-text", "No GitHub repositories tracked yet."));
    } else {
      const ghList = el("div", "la-gh-list");
      for (const repo of githubRepos) {
        const row = el("div", "la-gh-row");
        const top = el("div", "oa-row");
        top.appendChild(el("strong", "", repo.full_name || `${repo.owner}/${repo.repo}`));
        const stats = el(
          "span",
          "meta-text",
          `Stars: ${formatHonestNumber(repo.stars_count)} · Forks: ${formatHonestNumber(repo.forks_count)}${repo.has_pat ? " · PAT encrypted" : ""}`
        );
        top.appendChild(stats);
        row.appendChild(top);

        const trend = githubTrendById.get(repo.id);
        if (trend) {
          const gain = trend.periodStarsGain !== null && trend.periodStarsGain !== undefined
            ? `+${trend.periodStarsGain} stars (${trend.starsPerDay ?? "—"}/day)`
            : "Need >= 2 snapshots for velocity";
          row.appendChild(el("p", "meta-text", `${liveAnalyticsPeriod}d Trend: ${gain} · Direction: ${trend.trendDirection || "flat"}`));
        }

        const acts = el("div", "dc-actions");
        const syncGhBtn = el("button", "ghost small", "Sync now");
        syncGhBtn.type = "button";
        syncGhBtn.addEventListener("click", async () => {
          syncGhBtn.disabled = true;
          try {
            await hooks.beFetch("/api/analytics/github/repos/" + encodeURIComponent(String(repo.id)) + "/sync", {
              method: "POST",
              body: "{}",
            });
            hooks.toast?.(`Synced ${repo.full_name}.`);
            await loadLiveAnalyticsAndGithub();
          } catch (err) {
            hooks.toast?.(err?.message || "GitHub sync failed.");
          } finally {
            if (syncGhBtn.isConnected) syncGhBtn.disabled = false;
          }
        });

        const trendBtn = el("button", "ghost small", `${liveAnalyticsPeriod}d Trend`);
        trendBtn.type = "button";
        trendBtn.addEventListener("click", async () => {
          trendBtn.disabled = true;
          try {
            const res = await hooks.beFetch(
              "/api/analytics/github/repos/" + encodeURIComponent(String(repo.id)) + "/trend" + wsQueryString({ period: liveAnalyticsPeriod })
            );
            githubTrendById.set(repo.id, res);
            renderLiveAnalyticsPanel();
          } catch (err) {
            hooks.toast?.(err?.message || "Could not load trend.");
          } finally {
            if (trendBtn.isConnected) trendBtn.disabled = false;
          }
        });

        const delGhBtn = el("button", "ghost small danger-text", "Remove");
        delGhBtn.type = "button";
        delGhBtn.addEventListener("click", async () => {
          delGhBtn.disabled = true;
          try {
            await hooks.beFetch("/api/analytics/github/repos/" + encodeURIComponent(String(repo.id)) + wsQueryString(), { method: "DELETE" });
            githubTrendById.delete(repo.id);
            await loadLiveAnalyticsAndGithub();
          } catch (err) {
            hooks.toast?.(err?.message || "Could not remove repo.");
          } finally {
            if (delGhBtn.isConnected) delGhBtn.disabled = false;
          }
        });

        acts.append(syncGhBtn, trendBtn, delGhBtn);
        row.appendChild(acts);
        ghList.appendChild(row);
      }
      ghCard.appendChild(ghList);
    }

    frag.appendChild(ghCard);
    panel.replaceChildren(frag);
  }

  // ---------- Initialization & Public API ----------

  function onConnectRendered() {
    renderAccountsConnectionStrip();
    renderDirectConnectPanel();
    renderOAuthConnectPanel();
    if (isSignedIn()) {
      void loadCatalog();
      void loadOAuthByokApps();
    }
  }

  function onConnectionsLoaded() {
    if (isSignedIn()) {
      void loadCatalog();
      void loadDirectConnections();
      void loadOAuthByokApps();
      if (canManageConnections()) void loadClientConnectLinks();
      void loadLiveAnalyticsAndGithub();
    } else {
      directConnections = [];
      byokApps = [];
      byokEnvProviders = [];
      clientConnectLinks = [];
      resetLiveAnalyticsScope(null);
      testFeedbackById.clear();
      scopeCheckByConnId.clear();
      migrateFeedbackByConnId.clear();
      renderDirectConnectPanel();
      renderOAuthConnectPanel();
      renderLiveAnalyticsPanel();
    }
    renderAccountsConnectionStrip();
  }

  function init(ctx) {
    if (ctx && typeof ctx === "object") hooks = ctx;
    loadParityModules(PARITY_MODULES);
    initTimeZones();
    mountAccountsShortcut();
    ensureDirectConnectPanel();
    ensureOAuthConnectPanel();
    ensureMetaPanel();
    ensureLiveAnalyticsPanel();
    ensurePlugsCampaignTab();
    renderDirectConnectPanel();
    renderOAuthConnectPanel();
    renderLiveAnalyticsPanel();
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
            renderOAuthConnectPanel();
            void loadCatalog();
            if (isSignedIn()) void loadOAuthByokApps();
          }
        }).observe(connectSection, { attributes: true, attributeFilter: ["class", "data-account-scope"] });
      }
      const campSection = document.getElementById("s-campaigns");
      if (campSection && !plugsObserver && typeof MutationObserver === "function") {
        plugsObserver = new MutationObserver(() => ensurePlugsCampaignTab());
        plugsObserver.observe(campSection, { childList: true });
      }
      const analyticsSection = document.getElementById("s-analytics");
      if (analyticsSection && typeof MutationObserver === "function") {
        new MutationObserver(() => {
          if (analyticsSection.classList.contains("active")) {
            renderLiveAnalyticsPanel();
            if (isSignedIn() && !liveChannelSummary && !liveAnalyticsLoading) {
              void loadLiveAnalyticsAndGithub();
            }
          }
        }).observe(analyticsSection, { attributes: true, attributeFilter: ["class"] });
      }
      if (typeof window !== "undefined") {
        window.addEventListener("omni:customers-changed", () => {
          renderDirectConnectPanel();
          renderOAuthConnectPanel();
        });
        window.addEventListener("omni:customer-filter-changed", () => renderDirectConnectPanel());
        window.addEventListener("pagehide", () => {
          pendingOAuthStart = null;
          metaSelections.clear();
          metaCallbackSelection = null;
          latestCreatedConnectLink = null;
        });
      }
    }

    if (safeServerBaseUrl()) void loadCatalog();
    if (isSignedIn()) {
      void loadDirectConnections();
      void loadOAuthByokApps();
    }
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
    focusOAuthPanel,
    loadOAuthByokApps,
    loadClientConnectLinks,
    loadPlugsAndAutomations,
    loadLiveAnalyticsAndGithub,
    onAnalyticsContextChanged,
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
