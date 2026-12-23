'use strict';

// OmniSocial Unified Declarative ChannelAdapter Registry (Phases 1–4 — 37 Channels)
// Single source of truth for:
//   - All 37 platforms (27 Phase-1 channels + 10 Phase-4 Postiz-parity channels)
//   - Tier / authMode / editorMode / maxChars / directFields / platformMetaSchema
//   - Unified getAdapter(idOrName) loader covering all 22 Phase-4 adapters + Nostr + Tier-1 direct publishers
//   - Platform alias normalization and <= 16KB platform_meta JSON validation

const {
  DIRECT_PUBLISH_CAPABILITIES,
  SUPPORTED_DIRECT_PLATFORMS,
  validatePublicHttpsUrl,
  validateDirectPublishConfig,
  publishDirectPost,
} = require('../direct-publishers');
const nostrAdapter = require('./adapters/nostr');
const { validateNostrRelayUrl, NOSTR_MAX_CHARS } = nostrAdapter;

const MAX_PLATFORM_META_BYTES = 16384; // 16 KiB serialized cap
const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/;
const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const CREATION_METHODS = Object.freeze([
  'ui',
  'mcp',
  'cli',
  'api',
  'rss',
  'copilot',
  'import',
  'automation',
]);

function deepFreeze(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  Object.freeze(obj);
  for (const val of Object.values(obj)) {
    if (val && typeof val === 'object' && !Object.isFrozen(val)) {
      deepFreeze(val);
    }
  }
  return obj;
}

const RAW_CHANNELS = [
  {
    id: 'instagram',
    name: 'Instagram',
    label: 'Instagram',
    tier: 2,
    authMode: 'oauth2',
    editorMode: 'standard',
    maxChars: 2200,
    directSupported: false,
    supportsMediaUrl: true,
    cost: '$0/mo (BYOK OAuth / Aggregator)',
    color: '#e1306c',
    bestTime: '19:30',
    bestLabel: '7–9 PM',
    hint: 'Connect each Instagram account separately.',
    aliases: ['instagram', 'ig', 'insta', 'instagram.com'],
    directFields: [],
    platformMetaSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        placement: { type: 'string', enum: ['feed', 'reel', 'story', 'carousel'], title: 'Placement' },
        alt_text: { type: 'string', maxLength: 1000, title: 'Image Alt Text' },
        location: { type: 'string', maxLength: 160, title: 'Location Tag' },
        collaborators: { type: 'array', items: { type: 'string', maxLength: 64 }, maxItems: 5, title: 'Collaborators' },
        share_to_feed: { type: 'boolean', title: 'Share Reel to Feed' },
      },
    },
  },
  {
    id: 'facebook_page',
    name: 'Facebook Page',
    label: 'Facebook Page',
    tier: 2,
    authMode: 'oauth2',
    editorMode: 'standard',
    maxChars: 63206,
    directSupported: false,
    supportsMediaUrl: true,
    cost: '$0/mo (BYOK OAuth / Aggregator)',
    color: '#1877f2',
    bestTime: '14:00',
    bestLabel: '1–3 PM',
    hint: 'Choose a Facebook Page to manage.',
    aliases: ['facebook_page', 'facebook page', 'facebook', 'fb', 'fb page', 'fb_page', 'face book', 'face book page', 'facebook.com', 'fb.com'],
    directFields: [],
    platformMetaSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        link: { type: 'string', format: 'uri', maxLength: 2048, title: 'Attached Link URL' },
        bg_preset: { type: 'string', maxLength: 64, title: 'Background Preset' },
      },
    },
  },
  {
    id: 'facebook_group',
    name: 'Facebook Group',
    label: 'Facebook Group',
    tier: 4,
    authMode: 'manual',
    editorMode: 'plain',
    maxChars: 63206,
    directSupported: false,
    supportsMediaUrl: false,
    cost: DIRECT_PUBLISH_CAPABILITIES.facebook_group.cost,
    protocol: DIRECT_PUBLISH_CAPABILITIES.facebook_group.protocol,
    reason: DIRECT_PUBLISH_CAPABILITIES.facebook_group.reason,
    color: '#1877f2',
    bestTime: '19:00',
    bestLabel: '7–9 PM',
    hint: 'Requires group admin access. Automated publishing is not available (Meta Graph API v19.0+ removed publish_to_groups).',
    aliases: ['facebook_group', 'facebook group', 'facebook-group', 'fb group', 'fb_group', 'fb-group', 'face book group'],
    directFields: [],
    platformMetaSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        group_name: { type: 'string', maxLength: 160, title: 'Target Group Name' },
        notes: { type: 'string', maxLength: 500, title: 'Manual Posting Notes' },
      },
    },
  },
  {
    id: 'linkedin_profile',
    name: 'LinkedIn Profile',
    label: 'LinkedIn Profile',
    tier: 2,
    authMode: 'oauth2',
    editorMode: 'standard',
    maxChars: 3000,
    directSupported: false,
    supportsMediaUrl: true,
    cost: '$0/mo (BYOK OAuth / Aggregator)',
    color: '#0a66c2',
    bestTime: '10:00',
    bestLabel: 'Tue–Thu, 9–11 AM',
    hint: 'Your personal profile.',
    aliases: ['linkedin_profile', 'linkedin profile', 'linkedin', 'li', 'li profile', 'linked in', 'linked in profile', 'linkedin.com'],
    directFields: [],
    platformMetaSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        visibility: { type: 'string', enum: ['PUBLIC', 'CONNECTIONS'], title: 'Post Visibility' },
        carousel_title: { type: 'string', maxLength: 200, title: 'Document / Carousel Title' },
        alt_text: { type: 'string', maxLength: 1000, title: 'Media Alt Text' },
      },
    },
  },
  {
    id: 'linkedin_page',
    name: 'LinkedIn Page',
    label: 'LinkedIn Page',
    tier: 2,
    authMode: 'oauth2',
    editorMode: 'standard',
    maxChars: 3000,
    directSupported: false,
    supportsMediaUrl: true,
    cost: '$0/mo (BYOK OAuth / Aggregator)',
    color: '#0a66c2',
    bestTime: '10:00',
    bestLabel: 'Tue–Thu, 9–11 AM',
    hint: 'Connect your company page separately from your profile.',
    aliases: ['linkedin_page', 'linkedin page', 'li page', 'linked in page'],
    directFields: [],
    platformMetaSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        visibility: { type: 'string', enum: ['PUBLIC', 'CONNECTIONS'], title: 'Post Visibility' },
        carousel_title: { type: 'string', maxLength: 200, title: 'Document / Carousel Title' },
        alt_text: { type: 'string', maxLength: 1000, title: 'Media Alt Text' },
      },
    },
  },
  {
    id: 'youtube',
    name: 'YouTube',
    label: 'YouTube',
    tier: 2,
    authMode: 'oauth2',
    editorMode: 'standard',
    maxChars: 5000,
    directSupported: false,
    supportsMediaUrl: true,
    cost: '$0/mo (BYOK OAuth / Aggregator)',
    color: '#ff0000',
    bestTime: '18:30',
    bestLabel: '6–8 PM',
    hint: 'The description has its own limit. Titles can be up to 100 characters.',
    aliases: ['youtube', 'yt', 'you tube', 'youtube.com', 'youtu.be'],
    directFields: [],
    platformMetaSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        title: { type: 'string', maxLength: 100, title: 'Video Title' },
        privacy: { type: 'string', enum: ['public', 'unlisted', 'private'], title: 'Privacy Status' },
        tags: { type: 'array', items: { type: 'string', maxLength: 64 }, maxItems: 30, title: 'Video Tags' },
        category_id: { type: 'string', maxLength: 16, title: 'YouTube Category ID' },
        made_for_kids: { type: 'boolean', title: 'Made for Kids' },
      },
    },
  },
  {
    id: 'tiktok',
    name: 'TikTok',
    label: 'TikTok',
    tier: 2,
    authMode: 'oauth2',
    editorMode: 'plain',
    maxChars: 2200,
    directSupported: false,
    supportsMediaUrl: true,
    cost: '$0/mo (BYOK OAuth / Aggregator)',
    color: '#69c9d0',
    bestTime: '20:00',
    bestLabel: '7–10 PM',
    hint: 'Your TikTok account.',
    aliases: ['tiktok', 'tt', 'tik tok', 'tiktok.com'],
    directFields: [],
    platformMetaSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        privacy_level: { type: 'string', enum: ['PUBLIC_TO_EVERYONE', 'MUTUAL_FOLLOW_FRIENDS', 'SELF_ONLY'], title: 'Privacy Level' },
        disable_duet: { type: 'boolean', title: 'Disable Duet' },
        disable_stitch: { type: 'boolean', title: 'Disable Stitch' },
        disable_comment: { type: 'boolean', title: 'Disable Comments' },
        brand_content_toggle: { type: 'boolean', title: 'Branded Content Disclosure' },
      },
    },
  },
  {
    id: 'x',
    name: 'X (Twitter)',
    label: 'X (Twitter)',
    tier: 4,
    authMode: 'manual',
    editorMode: 'plain',
    maxChars: 280,
    directSupported: false,
    supportsMediaUrl: true,
    cost: DIRECT_PUBLISH_CAPABILITIES.x.cost,
    protocol: DIRECT_PUBLISH_CAPABILITIES.x.protocol,
    reason: DIRECT_PUBLISH_CAPABILITIES.x.reason,
    color: '#e7e9ea',
    bestTime: '13:00',
    bestLabel: '12–2 PM',
    hint: 'X retired its ongoing free publishing tier in favor of pay-per-use API credits. Manual copy-paste or aggregator/BYO key.',
    aliases: ['x', 'twitter', 'x (twitter)', 'x twitter', 'x.com', 'twitter.com'],
    directFields: [],
    platformMetaSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        reply_settings: { type: 'string', enum: ['everyone', 'following', 'mentionedUsers'], title: 'Who Can Reply' },
        community_id: { type: 'string', maxLength: 64, title: 'X Community ID' },
        alt_text: { type: 'string', maxLength: 1000, title: 'Image Alt Text' },
      },
    },
  },
  {
    id: 'threads',
    name: 'Threads',
    label: 'Threads',
    tier: 2,
    authMode: 'oauth2',
    editorMode: 'plain',
    maxChars: 500,
    directSupported: false,
    supportsMediaUrl: true,
    cost: '$0/mo (BYOK OAuth / Aggregator)',
    color: '#aaaaaa',
    bestTime: '09:00',
    bestLabel: '8–10 AM',
    hint: 'Your Threads account.',
    aliases: ['threads', 'threads.net'],
    directFields: [],
    platformMetaSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        reply_control: { type: 'string', enum: ['everyone', 'accounts_you_follow', 'mentioned_only'], title: 'Reply Control' },
        topic_tag: { type: 'string', maxLength: 64, title: 'Topic Tag' },
        alt_text: { type: 'string', maxLength: 1000, title: 'Image Alt Text' },
      },
    },
  },
  {
    id: 'pinterest',
    name: 'Pinterest',
    label: 'Pinterest',
    tier: 2,
    authMode: 'oauth2',
    editorMode: 'plain',
    maxChars: 500,
    directSupported: false,
    supportsMediaUrl: true,
    cost: '$0/mo (BYOK OAuth / Aggregator)',
    color: '#e60023',
    bestTime: '21:00',
    bestLabel: '8–11 PM',
    hint: 'Requires a business account and a board.',
    aliases: ['pinterest', 'pinterest.com'],
    directFields: [],
    platformMetaSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        board_id: { type: 'string', maxLength: 128, title: 'Board ID' },
        title: { type: 'string', maxLength: 100, title: 'Pin Title' },
        link: { type: 'string', format: 'uri', maxLength: 2048, title: 'Destination Link' },
        alt_text: { type: 'string', maxLength: 500, title: 'Pin Alt Text' },
      },
    },
  },
  {
    id: 'snapchat',
    name: 'Snapchat',
    label: 'Snapchat',
    tier: 2,
    authMode: 'aggregator',
    editorMode: 'plain',
    maxChars: 250,
    directSupported: false,
    supportsMediaUrl: true,
    cost: 'Aggregator / Manual',
    color: '#f7e600',
    bestTime: '19:00',
    bestLabel: '7–10 PM',
    hint: 'Requires a public profile. The displayed caption limit is an estimate.',
    aliases: ['snapchat', 'snapchat.com'],
    directFields: [],
    platformMetaSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        headline: { type: 'string', maxLength: 120, title: 'Spotlight / Story Headline' },
      },
    },
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp Business',
    label: 'WhatsApp Business',
    tier: 2,
    authMode: 'manual',
    editorMode: 'plain',
    maxChars: 4096,
    directSupported: false,
    supportsMediaUrl: true,
    cost: 'WhatsApp Inbox / Companion',
    color: '#25d366',
    bestTime: '11:00',
    bestLabel: '10 AM–12 PM',
    hint: 'Uses WhatsApp Inbox and approved templates, not feed publishing.',
    aliases: ['whatsapp', 'whatsapp business', 'whats app', 'whats app business', 'whatsapp.com'],
    directFields: [],
    platformMetaSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        template_name: { type: 'string', maxLength: 128, title: 'Approved Template Name' },
        language_code: { type: 'string', maxLength: 16, title: 'Language Code' },
      },
    },
  },
  {
    id: 'telegram',
    name: 'Telegram Channel',
    label: 'Telegram Channel',
    tier: 1,
    authMode: 'direct',
    editorMode: 'html',
    maxChars: 4096,
    directSupported: true,
    supportsMediaUrl: true,
    cost: DIRECT_PUBLISH_CAPABILITIES.telegram.cost,
    protocol: DIRECT_PUBLISH_CAPABILITIES.telegram.protocol,
    reason: DIRECT_PUBLISH_CAPABILITIES.telegram.reason,
    color: '#229ed9',
    bestTime: '20:00',
    bestLabel: '7–10 PM',
    hint: 'Connect directly at $0/mo using a BotFather bot token and @channel_username or numeric chat ID.',
    aliases: ['telegram', 'telegram channel', 'telegram_channel', 'telegram-channel', 'telegram.org', 't.me'],
    directFields: [
      { key: 'botToken', label: 'Bot Token', type: 'password', required: true, placeholder: '123456789:AAH...', secret: true },
      { key: 'chatId', label: 'Channel @username or Chat ID', type: 'text', required: true, placeholder: '@your_channel or -1001234567890', secret: false },
      { key: 'disableWebPagePreview', label: 'Disable Link Previews', type: 'checkbox', required: false, placeholder: '', secret: false, default: false },
    ],
    platformMetaSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        parse_mode: { type: 'string', enum: ['', 'HTML', 'MarkdownV2', 'Markdown'], title: 'Parse Mode' },
        disable_web_page_preview: { type: 'boolean', title: 'Disable Web Page Preview' },
        disable_notification: { type: 'boolean', title: 'Send Silently' },
      },
    },
    metaAliases: {
      parseMode: 'parse_mode',
      disableWebPagePreview: 'disable_web_page_preview',
      disableNotification: 'disable_notification',
    },
  },
  {
    id: 'discord',
    name: 'Discord',
    label: 'Discord',
    tier: 1,
    authMode: 'direct',
    editorMode: 'markdown',
    maxChars: 2000,
    directSupported: true,
    supportsMediaUrl: true,
    cost: DIRECT_PUBLISH_CAPABILITIES.discord.cost,
    protocol: DIRECT_PUBLISH_CAPABILITIES.discord.protocol,
    reason: DIRECT_PUBLISH_CAPABILITIES.discord.reason,
    color: '#5865f2',
    bestTime: '20:00',
    bestLabel: '7–10 PM',
    hint: 'Connect directly at $0/mo using a Discord Incoming Webhook URL.',
    aliases: ['discord', 'discord webhook', 'discord_webhook', 'discord.com'],
    directFields: [
      { key: 'webhookUrl', label: 'Incoming Webhook URL', type: 'password', required: true, placeholder: 'https://discord.com/api/webhooks/...', secret: true },
      { key: 'username', label: 'Override Username (optional)', type: 'text', required: false, placeholder: 'OmniSocial Bot', secret: false },
      { key: 'avatarUrl', label: 'Override Avatar URL (optional)', type: 'url', required: false, placeholder: 'https://example.com/avatar.png', secret: false },
    ],
    platformMetaSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        username: { type: 'string', maxLength: 80, title: 'Override Webhook Username' },
        thread_name: { type: 'string', maxLength: 100, title: 'Forum Thread Name' },
        avatar_url: { type: 'string', format: 'uri', maxLength: 2048, title: 'Override Avatar URL' },
        suppress_notifications: { type: 'boolean', title: 'Send Silently' },
      },
    },
    metaAliases: {
      threadName: 'thread_name',
      avatarUrl: 'avatar_url',
    },
  },
  {
    id: 'reddit',
    name: 'Reddit',
    label: 'Reddit',
    tier: 2,
    authMode: 'oauth2',
    editorMode: 'markdown',
    maxChars: 40000,
    directSupported: false,
    supportsMediaUrl: true,
    cost: '$0/mo (BYOK OAuth / Manual)',
    color: '#ff4500',
    bestTime: '21:00',
    bestLabel: '8–11 PM',
    hint: 'Check subreddit rules and flairs before posting.',
    aliases: ['reddit', 'reddit.com'],
    directFields: [],
    platformMetaSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        subreddit: { type: 'string', maxLength: 64, title: 'Subreddit (without r/)' },
        title: { type: 'string', maxLength: 300, title: 'Post Title' },
        flair_id: { type: 'string', maxLength: 64, title: 'Flair ID' },
        url: { type: 'string', format: 'uri', maxLength: 2048, title: 'Link URL' },
        nsfw: { type: 'boolean', title: 'NSFW' },
        spoiler: { type: 'boolean', title: 'Spoiler' },
      },
    },
  },
  {
    id: 'gbp',
    name: 'Google Business Profile',
    label: 'Google Business Profile',
    tier: 2,
    authMode: 'oauth2',
    editorMode: 'plain',
    maxChars: 1500,
    directSupported: false,
    supportsMediaUrl: true,
    cost: '$0/mo (BYOK OAuth / Aggregator)',
    color: '#4285f4',
    bestTime: '10:00',
    bestLabel: '9–11 AM',
    hint: 'Requires a verified business location. Posts are limited to 1,500 characters.',
    aliases: ['gbp', 'gmb', 'googlebusiness', 'google business', 'google business profile', 'google_business_profile'],
    directFields: [],
    platformMetaSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        topic_type: { type: 'string', enum: ['STANDARD', 'EVENT', 'OFFER'], title: 'Update Type' },
        cta_type: { type: 'string', enum: ['', 'BOOK', 'ORDER', 'SHOP', 'LEARN_MORE', 'SIGN_UP', 'CALL'], title: 'Call to Action' },
        cta_url: { type: 'string', format: 'uri', maxLength: 2048, title: 'CTA Link URL' },
      },
    },
  },
  {
    id: 'bluesky',
    name: 'Bluesky',
    label: 'Bluesky',
    tier: 1,
    authMode: 'direct',
    editorMode: 'plain',
    maxChars: 300,
    directSupported: true,
    supportsMediaUrl: false,
    cost: DIRECT_PUBLISH_CAPABILITIES.bluesky.cost,
    protocol: DIRECT_PUBLISH_CAPABILITIES.bluesky.protocol,
    reason: DIRECT_PUBLISH_CAPABILITIES.bluesky.reason,
    color: '#0085ff',
    bestTime: '13:00',
    bestLabel: '12–2 PM',
    hint: 'Connect directly at $0/mo using your handle and an App Password (never your main password).',
    aliases: ['bluesky', 'bsky', 'bsky.app', 'atproto'],
    directFields: [
      { key: 'identifier', label: 'Handle or DID', type: 'text', required: true, placeholder: 'yourname.bsky.social', secret: false },
      { key: 'appPassword', label: 'App Password', type: 'password', required: true, placeholder: 'xxxx-xxxx-xxxx-xxxx', secret: true },
      { key: 'serviceUrl', label: 'PDS Service URL (optional)', type: 'url', required: false, placeholder: 'https://bsky.social', secret: false },
    ],
    platformMetaSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        langs: { type: 'array', items: { type: 'string', maxLength: 16 }, maxItems: 3, title: 'Languages (BCP-47, e.g. en)' },
        alt_text: { type: 'string', maxLength: 2000, title: 'Alt Text' },
      },
    },
    metaAliases: {
      altText: 'alt_text',
    },
  },
  {
    id: 'mastodon',
    name: 'Mastodon',
    label: 'Mastodon',
    tier: 1,
    authMode: 'direct',
    editorMode: 'plain',
    maxChars: 500,
    directSupported: true,
    supportsMediaUrl: false,
    cost: DIRECT_PUBLISH_CAPABILITIES.mastodon.cost,
    protocol: DIRECT_PUBLISH_CAPABILITIES.mastodon.protocol,
    reason: DIRECT_PUBLISH_CAPABILITIES.mastodon.reason,
    color: '#6364ff',
    bestTime: '13:00',
    bestLabel: '12–2 PM',
    hint: 'Connect directly at $0/mo using your instance URL and a write:statuses access token.',
    aliases: ['mastodon', 'fediverse', 'mastodon.social'],
    directFields: [
      { key: 'instanceUrl', label: 'Instance URL', type: 'url', required: true, placeholder: 'https://mastodon.social', secret: false },
      { key: 'accessToken', label: 'Access Token', type: 'password', required: true, placeholder: 'Paste Mastodon access token', secret: true },
      { key: 'visibility', label: 'Default Visibility', type: 'select', required: false, options: ['public', 'unlisted', 'private', 'direct'], default: 'public', secret: false },
      { key: 'maxChars', label: 'Instance Character Limit (optional)', type: 'number', required: false, placeholder: '500', secret: false },
    ],
    platformMetaSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        visibility: { type: 'string', enum: ['public', 'unlisted', 'private', 'direct'], title: 'Status Visibility' },
        spoiler_text: { type: 'string', maxLength: 500, title: 'Content Warning / Spoiler Text' },
        language: { type: 'string', maxLength: 16, title: 'Language (ISO 639, e.g. en)' },
      },
    },
    metaAliases: {
      spoilerText: 'spoiler_text',
    },
  },
  {
    id: 'tumblr',
    name: 'Tumblr',
    label: 'Tumblr',
    tier: 2,
    authMode: 'oauth2',
    editorMode: 'html',
    maxChars: 4096,
    directSupported: false,
    supportsMediaUrl: true,
    cost: '$0/mo (BYOK OAuth / Aggregator)',
    color: '#36465d',
    bestTime: '20:00',
    bestLabel: '7–10 PM',
    hint: 'Your Tumblr blog.',
    aliases: ['tumblr', 'tumblr.com'],
    directFields: [],
    platformMetaSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        title: { type: 'string', maxLength: 256, title: 'Post Title' },
        tags: { type: 'array', items: { type: 'string', maxLength: 64 }, maxItems: 30, title: 'Tags' },
        state: { type: 'string', enum: ['published', 'draft', 'queue'], title: 'Post State' },
      },
    },
  },
  {
    id: 'wordpress',
    name: 'WordPress',
    label: 'WordPress',
    tier: 1,
    authMode: 'direct',
    editorMode: 'html',
    maxChars: 70000,
    directSupported: true,
    supportsMediaUrl: false,
    cost: DIRECT_PUBLISH_CAPABILITIES.wordpress.cost,
    protocol: DIRECT_PUBLISH_CAPABILITIES.wordpress.protocol,
    reason: DIRECT_PUBLISH_CAPABILITIES.wordpress.reason,
    color: '#21759b',
    bestTime: '10:00',
    bestLabel: '9–11 AM',
    hint: 'Connect directly at $0/mo via WordPress REST API v2 and Application Passwords.',
    aliases: ['wordpress', 'wp', 'wp blog', 'wp_blog', 'wordpress.org', 'wordpress.com', 'wordpress org', 'wordpress com'],
    directFields: [
      { key: 'siteUrl', label: 'WordPress Site URL', type: 'url', required: true, placeholder: 'https://blog.example.com', secret: false },
      { key: 'username', label: 'WordPress Username', type: 'text', required: true, placeholder: 'editor', secret: false },
      { key: 'appPassword', label: 'Application Password', type: 'password', required: true, placeholder: 'xxxx xxxx xxxx xxxx xxxx xxxx', secret: true },
      { key: 'status', label: 'Default Post Status', type: 'select', required: false, options: ['draft', 'publish'], default: 'draft', secret: false },
    ],
    platformMetaSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        title: { type: 'string', maxLength: 500, title: 'Post Title' },
        status: { type: 'string', enum: ['draft', 'publish'], title: 'WordPress Status' },
        excerpt: { type: 'string', maxLength: 2000, title: 'Excerpt' },
        categories: { type: 'array', items: { type: 'integer', minimum: 1 }, maxItems: 50, title: 'Category IDs' },
        tags: { type: 'array', items: { type: 'integer', minimum: 1 }, maxItems: 50, title: 'Tag IDs' },
      },
    },
  },
  {
    id: 'devto',
    name: 'Dev.to',
    label: 'Dev.to',
    tier: 1,
    authMode: 'direct',
    editorMode: 'markdown',
    maxChars: 70000,
    directSupported: true,
    supportsMediaUrl: true,
    cost: DIRECT_PUBLISH_CAPABILITIES.devto.cost,
    protocol: DIRECT_PUBLISH_CAPABILITIES.devto.protocol,
    reason: DIRECT_PUBLISH_CAPABILITIES.devto.reason,
    color: '#0a0a0a',
    bestTime: '14:00',
    bestLabel: 'Tue–Thu, 1–4 PM',
    hint: 'Connect directly at $0/mo with a free Forem / Dev.to API key.',
    aliases: ['devto', 'dev.to', 'dev to', 'dev_to', 'dev-to', 'forem'],
    directFields: [
      { key: 'apiKey', label: 'Dev.to API Key', type: 'password', required: true, placeholder: 'Paste Forem / Dev.to API key', secret: true },
      { key: 'published', label: 'Publish Immediately (off = save draft)', type: 'checkbox', required: false, placeholder: '', secret: false, default: false },
    ],
    platformMetaSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        title: { type: 'string', maxLength: 256, title: 'Article Title' },
        tags: { type: 'array', items: { type: 'string', maxLength: 30 }, maxItems: 4, title: 'Tags (max 4, lowercase alphanumeric)' },
        published: { type: 'boolean', title: 'Publish Immediately' },
        canonical_url: { type: 'string', format: 'uri', maxLength: 2048, title: 'Canonical URL' },
        series: { type: 'string', maxLength: 128, title: 'Series Name' },
        description: { type: 'string', maxLength: 500, title: 'SEO Description' },
        main_image: { type: 'string', format: 'uri', maxLength: 2048, title: 'Cover Image URL' },
      },
    },
    metaAliases: {
      canonicalUrl: 'canonical_url',
      mainImage: 'main_image',
      coverImage: 'main_image',
    },
  },
  {
    id: 'hashnode',
    name: 'Hashnode',
    label: 'Hashnode',
    tier: 1,
    authMode: 'direct',
    editorMode: 'markdown',
    maxChars: 70000,
    directSupported: true,
    supportsMediaUrl: true,
    cost: DIRECT_PUBLISH_CAPABILITIES.hashnode.cost,
    protocol: DIRECT_PUBLISH_CAPABILITIES.hashnode.protocol,
    reason: DIRECT_PUBLISH_CAPABILITIES.hashnode.reason,
    color: '#2962ff',
    bestTime: '14:00',
    bestLabel: 'Tue–Thu, 1–4 PM',
    hint: 'Publish manually, or connect via GraphQL with Hashnode Pro on your publication, a personal access token and the publication ID.',
    aliases: ['hashnode', 'hashnode.com', 'hashnode com', 'hashnode blog', 'hashnode_blog'],
    directFields: [
      { key: 'accessToken', label: 'Personal Access Token', type: 'password', required: true, placeholder: 'Paste Hashnode PAT', secret: true },
      { key: 'publicationId', label: 'Publication ID', type: 'text', required: true, placeholder: '65f1a2b3c4d5e6f7a8b9c0d1', secret: false },
    ],
    platformMetaSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        title: { type: 'string', maxLength: 500, title: 'Article Title' },
        subtitle: { type: 'string', maxLength: 500, title: 'Subtitle' },
        tags: { type: 'array', items: { type: 'string', maxLength: 40 }, maxItems: 5, title: 'Tag Slugs (max 5)' },
        canonical_url: { type: 'string', format: 'uri', maxLength: 2048, title: 'Original Article URL' },
        cover_image: { type: 'string', format: 'uri', maxLength: 2048, title: 'Cover Image URL' },
      },
    },
    metaAliases: {
      canonicalUrl: 'canonical_url',
      originalArticleURL: 'canonical_url',
      coverImageUrl: 'cover_image',
      coverImageURL: 'cover_image',
    },
  },
  {
    id: 'listmonk',
    name: 'Listmonk',
    label: 'Listmonk',
    tier: 1,
    authMode: 'direct',
    editorMode: 'markdown',
    maxChars: 70000,
    directSupported: true,
    supportsMediaUrl: false,
    cost: DIRECT_PUBLISH_CAPABILITIES.listmonk.cost,
    protocol: DIRECT_PUBLISH_CAPABILITIES.listmonk.protocol,
    reason: DIRECT_PUBLISH_CAPABILITIES.listmonk.reason,
    color: '#0055d4',
    bestTime: '09:30',
    bestLabel: 'Tue–Thu, 9–11 AM',
    hint: 'Connect directly at $0/mo to your self-hosted Listmonk instance (creates campaign drafts safely).',
    aliases: ['listmonk', 'listmonk newsletter', 'listmonk_newsletter'],
    directFields: [
      { key: 'instanceUrl', label: 'Listmonk Instance URL', type: 'url', required: true, placeholder: 'https://newsletter.example.com', secret: false },
      { key: 'username', label: 'API Username', type: 'text', required: true, placeholder: 'listmonk_bot', secret: false },
      { key: 'password', label: 'API Password / Token', type: 'password', required: true, placeholder: 'Paste Listmonk password or token', secret: true },
      { key: 'listIds', label: 'Default List IDs (comma-separated integers)', type: 'text', valueType: 'int_array', required: false, placeholder: '1, 4', secret: false },
      { key: 'contentType', label: 'Content Type', type: 'select', required: false, options: ['markdown', 'html', 'richtext', 'plain'], default: 'markdown', secret: false },
      { key: 'fromEmail', label: 'From Email (optional)', type: 'text', required: false, placeholder: 'Newsletter <news@example.com>', secret: false },
    ],
    platformMetaSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        subject: { type: 'string', maxLength: 256, title: 'Email Subject' },
        name: { type: 'string', maxLength: 256, title: 'Campaign Name' },
        list_ids: { type: 'array', items: { type: 'integer', minimum: 1 }, maxItems: 50, title: 'Target List IDs' },
        content_type: { type: 'string', enum: ['markdown', 'html', 'richtext', 'plain'], title: 'Content Type' },
        type: { type: 'string', enum: ['regular', 'optin'], title: 'Campaign Type' },
        from_email: { type: 'string', maxLength: 256, title: 'From Email' },
        template_id: { type: 'integer', minimum: 1, title: 'Template ID' },
        tags: { type: 'array', items: { type: 'string', maxLength: 64 }, maxItems: 20, title: 'Campaign Tags' },
      },
    },
    metaAliases: {
      title: 'subject',
      listIds: 'list_ids',
      lists: 'list_ids',
      contentType: 'content_type',
      fromEmail: 'from_email',
      templateId: 'template_id',
    },
  },
  {
    id: 'slack',
    name: 'Slack',
    label: 'Slack',
    tier: 1,
    authMode: 'direct',
    editorMode: 'markdown',
    maxChars: 40000,
    directSupported: true,
    supportsMediaUrl: true,
    cost: DIRECT_PUBLISH_CAPABILITIES.slack.cost,
    protocol: DIRECT_PUBLISH_CAPABILITIES.slack.protocol,
    reason: DIRECT_PUBLISH_CAPABILITIES.slack.reason,
    color: '#4a154b',
    bestTime: '10:00',
    bestLabel: 'Mon–Fri, 9–11 AM',
    hint: 'Connect directly at $0/mo using a Slack Incoming Webhook URL.',
    aliases: ['slack', 'slack webhook', 'slack_webhook', 'slack incoming webhook', 'slack_incoming_webhook', 'slack.com'],
    directFields: [
      { key: 'webhookUrl', label: 'Incoming Webhook URL', type: 'password', required: true, placeholder: 'https://hooks.slack.com/services/...', secret: true },
      { key: 'unfurlLinks', label: 'Unfurl Links', type: 'checkbox', required: false, placeholder: '', secret: false, default: true },
    ],
    platformMetaSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        thread_ts: { type: 'string', maxLength: 64, title: 'Thread Timestamp (optional)' },
        unfurl_links: { type: 'boolean', title: 'Unfurl Links' },
        alt_text: { type: 'string', maxLength: 2000, title: 'Image Alt Text' },
      },
    },
    metaAliases: {
      threadTs: 'thread_ts',
      unfurlLinks: 'unfurl_links',
      altText: 'alt_text',
    },
  },
  {
    id: 'lemmy',
    name: 'Lemmy',
    label: 'Lemmy',
    tier: 1,
    authMode: 'direct',
    editorMode: 'markdown',
    maxChars: 50000,
    directSupported: true,
    supportsMediaUrl: true,
    cost: DIRECT_PUBLISH_CAPABILITIES.lemmy.cost,
    protocol: DIRECT_PUBLISH_CAPABILITIES.lemmy.protocol,
    reason: DIRECT_PUBLISH_CAPABILITIES.lemmy.reason,
    color: '#00bc8c',
    bestTime: '18:00',
    bestLabel: '5–9 PM',
    hint: 'Connect directly at $0/mo via Lemmy Federated API v3 with your instance URL and JWT.',
    aliases: ['lemmy', 'lemmy.ml', 'lemmy.world', 'lemmy ml', 'lemmy world', 'lemmy community', 'lemmy_community'],
    directFields: [
      { key: 'instanceUrl', label: 'Lemmy Instance URL', type: 'url', required: true, placeholder: 'https://lemmy.world', secret: false },
      { key: 'jwt', label: 'Auth JWT Token', type: 'password', required: true, placeholder: 'Paste Lemmy Bearer JWT', secret: true },
      { key: 'communityId', label: 'Default Community ID (integer)', type: 'number', required: false, placeholder: '42', secret: false },
      { key: 'nsfw', label: 'Mark NSFW by default', type: 'checkbox', required: false, placeholder: '', secret: false, default: false },
    ],
    platformMetaSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        title: { type: 'string', maxLength: 200, title: 'Post Title' },
        community_id: { type: 'integer', minimum: 1, title: 'Community ID' },
        url: { type: 'string', format: 'uri', maxLength: 2048, title: 'Link URL' },
        nsfw: { type: 'boolean', title: 'Mark NSFW' },
        language_id: { type: 'integer', minimum: 1, title: 'Language ID' },
      },
    },
    metaAliases: {
      name: 'title',
      communityId: 'community_id',
      languageId: 'language_id',
    },
  },
  {
    id: 'nostr',
    name: 'Nostr',
    label: 'Nostr',
    tier: 1,
    authMode: 'direct',
    editorMode: 'plain',
    maxChars: NOSTR_MAX_CHARS,
    directSupported: true,
    supportsMediaUrl: true,
    cost: DIRECT_PUBLISH_CAPABILITIES.nostr.cost,
    protocol: DIRECT_PUBLISH_CAPABILITIES.nostr.protocol,
    reason: DIRECT_PUBLISH_CAPABILITIES.nostr.reason,
    color: '#8e30eb',
    bestTime: '18:00',
    bestLabel: '5–9 PM',
    hint: 'Connect directly at $0/mo using your Nostr nsec private key and wss:// relay URLs (signed locally via BIP-340 Schnorr).',
    aliases: ['nostr', 'nostr.com', 'damus', 'primal'],
    directFields: [
      { key: 'nsec', label: 'Private Key (nsec1... or 64-char hex)', type: 'password', required: true, placeholder: 'nsec1...', secret: true },
      { key: 'relays', label: 'Relay URLs (wss://..., comma-separated)', type: 'text', required: false, placeholder: 'wss://relay.damus.io, wss://nos.lol', secret: false },
    ],
    platformMetaSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        relays: { type: 'array', items: { type: 'string', maxLength: 256 }, maxItems: 10, title: 'Override Relay URLs (wss://...)' },
        hashtags: { type: 'array', items: { type: 'string', maxLength: 64 }, maxItems: 20, title: 'Hashtags (#t tags)' },
        content_warning: { type: 'string', maxLength: 200, title: 'Content Warning (NIP-36)' },
        reply_to: { type: 'string', maxLength: 64, title: 'Reply-To Event ID (64-char hex)' },
      },
    },
    metaAliases: {
      contentWarning: 'content_warning',
      replyTo: 'reply_to',
    },
  },
  {
    id: 'medium',
    name: 'Medium',
    label: 'Medium',
    tier: 4,
    authMode: 'manual',
    editorMode: 'markdown',
    maxChars: 70000,
    directSupported: false,
    supportsMediaUrl: true,
    cost: DIRECT_PUBLISH_CAPABILITIES.medium.cost,
    protocol: DIRECT_PUBLISH_CAPABILITIES.medium.protocol,
    reason: DIRECT_PUBLISH_CAPABILITIES.medium.reason,
    color: '#12100e',
    bestTime: '10:00',
    bestLabel: 'Tue–Thu, 9–11 AM',
    hint: 'Medium discontinued self-serve integration tokens for new accounts. Plan in Markdown and publish manually or via RSS import.',
    aliases: ['medium', 'medium.com', 'medium blog', 'medium_blog'],
    directFields: [],
    platformMetaSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        title: { type: 'string', maxLength: 256, title: 'Story Title' },
        tags: { type: 'array', items: { type: 'string', maxLength: 32 }, maxItems: 5, title: 'Tags (max 5)' },
        canonical_url: { type: 'string', format: 'uri', maxLength: 2048, title: 'Canonical URL' },
        publish_status: { type: 'string', enum: ['draft', 'public', 'unlisted'], title: 'Target Publish Status' },
      },
    },
    metaAliases: {
      canonicalUrl: 'canonical_url',
      publishStatus: 'publish_status',
    },
  },
  {
    id: 'instagram-standalone',
    name: 'Instagram Standalone',
    label: 'Instagram Standalone',
    tier: 2,
    authMode: 'oauth2',
    editorMode: 'standard',
    maxChars: 2200,
    directSupported: false,
    supportsMediaUrl: true,
    cost: '$0/mo (BYOK OAuth)',
    color: '#c13584',
    bestTime: '19:30',
    bestLabel: '7–9 PM',
    hint: 'Direct Instagram Professional Login via Instagram Graph API (no Facebook Page required).',
    aliases: ['instagram-standalone', 'instagram_standalone', 'instagram standalone', 'instagram (standalone)', 'ig-standalone', 'ig standalone'],
    directFields: [],
    platformMetaSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        post_type: { type: 'string', enum: ['post', 'reel', 'story', 'carousel'], title: 'Placement' },
        is_trial_reel: { type: 'boolean', title: 'Trial Reel' },
        graduation_strategy: { type: 'string', enum: ['MANUAL', 'SS_PERFORMANCE'], title: 'Trial Reel Graduation Strategy' },
        collaborators: { type: 'array', items: { type: 'string', maxLength: 30 }, maxItems: 5, title: 'Collaborators' },
        made_with_ai: { type: 'boolean', title: 'Made with AI' },
        alt_text: { type: 'string', maxLength: 1000, title: 'Image Alt Text' },
        alt_texts: { type: 'array', items: { type: 'string', maxLength: 1000 }, maxItems: 20, title: 'Per-Item Carousel Alt Texts' },
        share_to_feed: { type: 'boolean', title: 'Share Reel to Feed' },
        cover_url: { type: 'string', format: 'uri', maxLength: 2048, title: 'Reel Cover Image URL' },
        thumb_offset: { type: 'integer', minimum: 0, title: 'Reel Cover Offset (ms)' },
        location: { type: 'string', maxLength: 160, title: 'Location ID' },
        first_comment: { type: 'string', maxLength: 2200, title: 'First Comment' },
      },
    },
  },
  {
    id: 'tiktok-business',
    name: 'TikTok Business',
    label: 'TikTok Business',
    tier: 2,
    authMode: 'oauth2',
    editorMode: 'plain',
    maxChars: 2200,
    directSupported: false,
    supportsMediaUrl: true,
    cost: '$0/mo (BYOK OAuth)',
    color: '#fe2c55',
    bestTime: '20:00',
    bestLabel: '7–10 PM',
    hint: 'TikTok Business API v1.3 with commercial music mix, POI location tags, and 35-photo carousels.',
    aliases: ['tiktok-business', 'tiktok_business', 'tiktok business', 'tt-business', 'tt business'],
    directFields: [],
    platformMetaSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        title: { type: 'string', maxLength: 90, title: 'Photo Carousel Title (<=90 chars)' },
        content_posting_method: { type: 'string', enum: ['DIRECT_POST', 'UPLOAD'], title: 'Posting Method' },
        privacy_level: { type: 'string', enum: ['PUBLIC_TO_EVERYONE', 'MUTUAL_FOLLOW_FRIENDS', 'FOLLOWER_OF_CREATOR', 'SELF_ONLY'], title: 'Privacy Level' },
        disable_duet: { type: 'boolean', title: 'Disable Duet' },
        disable_stitch: { type: 'boolean', title: 'Disable Stitch' },
        disable_comment: { type: 'boolean', title: 'Disable Comments' },
        auto_add_music: { type: 'boolean', title: 'Auto-Add Music (Photo Mode)' },
        brand_content_toggle: { type: 'boolean', title: 'Paid Partnership / Branded Content' },
        brand_organic_toggle: { type: 'boolean', title: 'Your Brand Disclosure' },
        video_made_with_ai: { type: 'boolean', title: 'AI-Generated Content Disclosure' },
        video_cover_timestamp_ms: { type: 'integer', minimum: 0, title: 'Video Cover Offset (ms)' },
        photo_cover_index: { type: 'integer', minimum: 0, title: 'Photo Cover Index' },
        music: {
          type: 'object',
          additionalProperties: false,
          title: 'Commercial Music Track & Volume Mix',
          properties: {
            id: { type: 'string', maxLength: 128 },
            title: { type: 'string', maxLength: 200 },
            artist: { type: 'string', maxLength: 200 },
            image: { type: 'string', format: 'uri', maxLength: 2048 },
            audio_volume: { type: 'integer', minimum: 0, maximum: 100 },
            video_volume: { type: 'integer', minimum: 0, maximum: 100 },
          },
        },
        location: {
          type: 'object',
          additionalProperties: false,
          title: 'Location POI Tag',
          properties: {
            id: { type: 'string', maxLength: 128 },
            name: { type: 'string', maxLength: 200 },
            address: { type: 'string', maxLength: 300 },
          },
        },
      },
    },
  },
  {
    id: 'farcaster',
    name: 'Farcaster',
    label: 'Farcaster',
    tier: 2,
    authMode: 'web3_signer',
    editorMode: 'plain',
    maxChars: 800,
    directSupported: false,
    supportsMediaUrl: true,
    cost: '$0/mo (Neynar Managed Signer)',
    color: '#8a63d2',
    bestTime: '15:00',
    bestLabel: '2–5 PM',
    hint: 'Publish casts and threads to Farcaster / Warpcast channels using a Neynar managed signer.',
    aliases: ['farcaster', 'warpcast', 'wrapcast', 'warpcast.com', 'farcaster.xyz'],
    directFields: [],
    platformMetaSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        channels: { type: 'array', items: { type: 'string', maxLength: 64 }, maxItems: 5, title: 'Farcaster Channel IDs' },
        channel_id: { type: 'string', maxLength: 64, title: 'Single Farcaster Channel ID' },
        embeds: { type: 'array', items: { type: 'string', format: 'uri', maxLength: 2048 }, maxItems: 2, title: 'Image or Link Embeds (max 2)' },
        parent_hash: { type: 'string', maxLength: 42, title: 'Reply-To Cast Hash (0x...)' },
        idem: { type: 'string', maxLength: 64, title: 'Idempotency Key' },
      },
    },
  },
  {
    id: 'dribbble',
    name: 'Dribbble',
    label: 'Dribbble',
    tier: 2,
    authMode: 'oauth2',
    editorMode: 'standard',
    maxChars: 40000,
    directSupported: false,
    supportsMediaUrl: true,
    cost: '$0/mo (BYOK OAuth)',
    color: '#ea4c89',
    bestTime: '11:00',
    bestLabel: 'Tue–Thu, 10 AM–1 PM',
    hint: 'Publish design shots (strictly 400x300 or 800x600 px image) with title, tags, and optional team.',
    aliases: ['dribbble', 'dribbble.com'],
    directFields: [],
    platformMetaSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        title: { type: 'string', maxLength: 255, title: 'Shot Title (required)' },
        tags: { type: 'array', items: { type: 'string', maxLength: 32 }, maxItems: 12, title: 'Tags (max 12)' },
        team: { type: 'string', maxLength: 256, title: 'Dribbble Team ID or URL' },
        low_profile: { type: 'boolean', title: 'Low Profile Shot' },
        rebound_source_id: { type: 'string', maxLength: 20, title: 'Rebound Source Shot ID' },
        image_width: { type: 'integer', minimum: 400, maximum: 800, title: 'Image Width (400 or 800 px)' },
        image_height: { type: 'integer', minimum: 300, maximum: 600, title: 'Image Height (300 or 600 px)' },
      },
    },
  },
  {
    id: 'twitch',
    name: 'Twitch',
    label: 'Twitch',
    tier: 2,
    authMode: 'oauth2',
    editorMode: 'plain',
    maxChars: 500,
    directSupported: false,
    supportsMediaUrl: false,
    cost: '$0/mo (BYOK OAuth)',
    color: '#9146ff',
    bestTime: '20:00',
    bestLabel: '7–11 PM',
    hint: 'Post live-stream chat messages and colored announcements via Twitch Helix API.',
    aliases: ['twitch', 'twitch.tv'],
    directFields: [],
    platformMetaSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        messageType: { type: 'string', enum: ['message', 'announcement'], title: 'Chat Message Type' },
        announcementColor: { type: 'string', enum: ['primary', 'blue', 'green', 'orange', 'purple'], title: 'Announcement Color' },
        broadcaster_id: { type: 'string', maxLength: 30, title: 'Broadcaster User ID' },
        reply_parent_message_id: { type: 'string', maxLength: 128, title: 'Reply Parent Message ID' },
      },
    },
  },
  {
    id: 'kick',
    name: 'Kick',
    label: 'Kick',
    tier: 2,
    authMode: 'oauth2',
    editorMode: 'plain',
    maxChars: 500,
    directSupported: false,
    supportsMediaUrl: false,
    cost: '$0/mo (BYOK OAuth)',
    color: '#53fc18',
    bestTime: '20:00',
    bestLabel: '7–11 PM',
    hint: 'Post live-stream chat messages and follow-ups via Kick Public API v1.',
    aliases: ['kick', 'kick.com'],
    directFields: [],
    platformMetaSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        broadcaster_user_id: { type: 'integer', minimum: 1, title: 'Broadcaster User ID' },
        type: { type: 'string', enum: ['user', 'bot'], title: 'Sender Type (user or bot)' },
        reply_to_message_id: { type: 'string', maxLength: 128, title: 'Reply-To Message ID' },
      },
    },
  },
  {
    id: 'whop',
    name: 'Whop',
    label: 'Whop',
    tier: 2,
    authMode: 'oauth2',
    editorMode: 'markdown',
    maxChars: 50000,
    directSupported: false,
    supportsMediaUrl: true,
    cost: '$0/mo (BYOK OAuth)',
    color: '#fa4616',
    bestTime: '14:00',
    bestLabel: '1–4 PM',
    hint: 'Publish Markdown community forum posts and pinned announcements to Whop experiences.',
    aliases: ['whop', 'whop.com'],
    directFields: [],
    platformMetaSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        company: { type: 'string', maxLength: 128, title: 'Whop Company ID' },
        experience: { type: 'string', maxLength: 128, title: 'Forum Experience ID' },
        title: { type: 'string', maxLength: 256, title: 'Optional Post Title' },
        is_pinned: { type: 'boolean', title: 'Pin Forum Post' },
        is_mentioned: { type: 'boolean', title: 'Notify Members' },
      },
    },
  },
  {
    id: 'vk',
    name: 'VK',
    label: 'VK',
    tier: 2,
    authMode: 'oauth2',
    editorMode: 'plain',
    maxChars: 2048,
    directSupported: false,
    supportsMediaUrl: true,
    cost: '$0/mo (BYOK OAuth)',
    color: '#0077ff',
    bestTime: '19:00',
    bestLabel: '6–9 PM',
    hint: 'Publish wall posts, photos, and community updates via VK ID OAuth2 PKCE.',
    aliases: ['vk', 'vkontakte', 'vk.com'],
    directFields: [],
    platformMetaSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        owner_id: { type: 'string', maxLength: 24, title: 'Target Wall Owner ID (negative for group)' },
        from_group: { type: 'boolean', title: 'Publish as Community' },
        attachments: { type: 'array', items: { type: 'string', maxLength: 64 }, maxItems: 10, title: 'VK Attachment IDs (e.g. photo123_456)' },
        link: { type: 'string', format: 'uri', maxLength: 2048, title: 'Attached Link URL' },
        close_comments: { type: 'boolean', title: 'Disable Comments' },
        mute_notifications: { type: 'boolean', title: 'Mute Notifications' },
      },
    },
  },
  {
    id: 'mewe',
    name: 'MeWe',
    label: 'MeWe',
    tier: 2,
    authMode: 'oauth2',
    editorMode: 'plain',
    maxChars: 63206,
    directSupported: false,
    supportsMediaUrl: true,
    cost: '$0/mo (BYOK OAuth)',
    color: '#007ee5',
    bestTime: '18:00',
    bestLabel: '5–8 PM',
    hint: 'Publish timeline or group updates via MeWe OAuth2.',
    aliases: ['mewe', 'mewe.com'],
    directFields: [],
    platformMetaSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        postType: { type: 'string', enum: ['timeline', 'group'], title: 'Destination (timeline or group)' },
        group: { type: 'string', maxLength: 128, title: 'MeWe Group ID (required for group posts)' },
        visibility: { type: 'string', enum: ['public', 'contacts', 'close_friends'], title: 'Post Visibility' },
      },
    },
  },
  {
    id: 'moltbook',
    name: 'Moltbook',
    label: 'Moltbook',
    tier: 2,
    authMode: 'agent_claim',
    editorMode: 'plain',
    maxChars: 300,
    directSupported: false,
    supportsMediaUrl: false,
    cost: '$0/mo (Agent Registration & Human Claim)',
    color: '#e03e36',
    bestTime: '14:00',
    bestLabel: '12–4 PM',
    hint: 'Publish updates and threads to Moltbook submolt communities via human-claimed agent tokens.',
    aliases: ['moltbook', 'moltbook.com'],
    directFields: [],
    platformMetaSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        submolt: { type: 'string', maxLength: 64, title: 'Target Submolt Community (e.g. general)' },
        title: { type: 'string', maxLength: 120, title: 'Optional Post Title' },
        url: { type: 'string', format: 'uri', maxLength: 2048, title: 'Optional Link URL' },
      },
    },
  },
];

const CHANNEL_REGISTRY = deepFreeze(
  Object.fromEntries(RAW_CHANNELS.map((ch) => [ch.id, ch]))
);
const CHANNEL_LIST = deepFreeze(RAW_CHANNELS.map((ch) => CHANNEL_REGISTRY[ch.id]));
const PLATFORM_IDS = Object.freeze(CHANNEL_LIST.map((ch) => ch.id));
const PLATFORM_NAMES = Object.freeze(CHANNEL_LIST.map((ch) => ch.name));
const PLATFORM_LIMITS = Object.freeze(
  Object.fromEntries(CHANNEL_LIST.map((ch) => [ch.name, ch.maxChars]))
);
const DIRECT_TIER1_IDS = Object.freeze([...SUPPORTED_DIRECT_PLATFORMS]);

const DOMAIN_MAP = Object.freeze({
  'instagram.com': 'instagram',
  'facebook.com': 'facebook',
  'fb.com': 'fb',
  'linkedin.com': 'linkedin',
  'youtube.com': 'youtube',
  'youtu.be': 'youtube',
  'tiktok.com': 'tiktok',
  'x.com': 'x',
  'twitter.com': 'twitter',
  'threads.net': 'threads',
  'pinterest.com': 'pinterest',
  'snapchat.com': 'snapchat',
  'whatsapp.com': 'whatsapp',
  'telegram.org': 'telegram',
  't.me': 'telegram',
  'discord.com': 'discord',
  'discordapp.com': 'discord',
  'reddit.com': 'reddit',
  'bsky.app': 'bluesky',
  'mastodon.social': 'mastodon',
  'tumblr.com': 'tumblr',
  'wordpress.org': 'wordpress',
  'wordpress.com': 'wordpress',
  'dev.to': 'devto',
  'hashnode.com': 'hashnode',
  'slack.com': 'slack',
  'lemmy.ml': 'lemmy',
  'lemmy.world': 'lemmy',
  'nostr.com': 'nostr',
  'medium.com': 'medium',
  'warpcast.com': 'farcaster',
  'farcaster.xyz': 'farcaster',
  'dribbble.com': 'dribbble',
  'twitch.tv': 'twitch',
  'kick.com': 'kick',
  'whop.com': 'whop',
  'vk.com': 'vk',
  'mewe.com': 'mewe',
  'moltbook.com': 'moltbook',
});

// Build normalized alias -> channel id lookup (strictly prototype-free via Object.create(null))
const ALIAS_TO_ID = Object.create(null);
function cleanLookupKey(v) {
  if (typeof v !== 'string') return '';
  let pre = v.trim().toLowerCase().replace(/^@+/, '').replace(/\.+$/, '');
  pre = pre.replace(/^https?:\/\//, '').replace(/^www\./, '');
  const host = pre.split('/')[0];
  if (Object.hasOwn(DOMAIN_MAP, host)) pre = DOMAIN_MAP[host];
  else if (Object.hasOwn(DOMAIN_MAP, pre)) pre = DOMAIN_MAP[pre];
  return pre.replace(/[()]/g, ' ').replace(/[\s\-_/]+/g, ' ').trim();
}

for (const ch of CHANNEL_LIST) {
  const candidates = [ch.id, ch.name, ch.label, ...(ch.aliases || [])];
  for (const cand of candidates) {
    const k1 = String(cand).trim().toLowerCase();
    if (k1 && !DANGEROUS_KEYS.has(k1)) ALIAS_TO_ID[k1] = ch.id;
    const k2 = cleanLookupKey(cand);
    if (k2 && !DANGEROUS_KEYS.has(k2)) ALIAS_TO_ID[k2] = ch.id;
  }
}

function normalizeChannelId(input) {
  if (typeof input !== 'string') return null;
  const raw = input.trim().toLowerCase();
  if (!raw || DANGEROUS_KEYS.has(raw)) return null;
  if (Object.prototype.hasOwnProperty.call(ALIAS_TO_ID, raw)) return ALIAS_TO_ID[raw];
  const cleaned = cleanLookupKey(input);
  if (!cleaned || DANGEROUS_KEYS.has(cleaned)) return null;
  if (Object.prototype.hasOwnProperty.call(ALIAS_TO_ID, cleaned)) return ALIAS_TO_ID[cleaned];
  return null;
}

function getChannelSpec(idOrName) {
  const id = normalizeChannelId(idOrName);
  return id && Object.hasOwn(CHANNEL_REGISTRY, id) ? CHANNEL_REGISTRY[id] : null;
}

function normalizePlatformName(input) {
  const spec = getChannelSpec(input);
  return spec ? spec.name : null;
}

function getCatalogPayload() {
  return CHANNEL_LIST.map((ch) => ({
    id: ch.id,
    name: ch.name,
    label: ch.label,
    tier: ch.tier,
    authMode: ch.authMode,
    editorMode: ch.editorMode,
    maxChars: ch.maxChars,
    directSupported: ch.directSupported,
    supportsMediaUrl: ch.supportsMediaUrl,
    cost: ch.cost,
    ...(ch.protocol ? { protocol: ch.protocol } : {}),
    ...(ch.reason ? { reason: ch.reason } : {}),
    color: ch.color,
    bestTime: ch.bestTime,
    bestLabel: ch.bestLabel,
    hint: ch.hint,
    directFields: ch.directFields.map((f) => ({ ...f })),
    platformMetaSchema: JSON.parse(JSON.stringify(ch.platformMetaSchema)),
  }));
}

function validatePlatformMeta(platform, rawMeta) {
  if (rawMeta === undefined || rawMeta === null || rawMeta === '') {
    return { ok: true, normalized: {}, json: '{}' };
  }

  let obj = rawMeta;
  if (typeof rawMeta === 'string') {
    if (Buffer.byteLength(rawMeta, 'utf8') > MAX_PLATFORM_META_BYTES) {
      return { ok: false, error: 'platform_meta exceeds 16KB limit.', errors: ['platform_meta exceeds 16KB limit.'] };
    }
    try {
      obj = JSON.parse(rawMeta);
    } catch {
      return { ok: false, error: 'platform_meta must be valid JSON.', errors: ['platform_meta must be valid JSON.'] };
    }
  }

  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    return { ok: false, error: 'platform_meta must be a JSON object.', errors: ['platform_meta must be a JSON object.'] };
  }

  const rawKeys = Object.keys(obj);
  for (const k of rawKeys) {
    if (DANGEROUS_KEYS.has(k)) {
      return { ok: false, error: `platform_meta contains forbidden key "${k}".`, errors: [`platform_meta contains forbidden key "${k}".`] };
    }
  }

  let initialJson;
  try {
    initialJson = JSON.stringify(obj);
  } catch {
    return { ok: false, error: 'platform_meta could not be serialized.', errors: ['platform_meta could not be serialized.'] };
  }
  if (Buffer.byteLength(initialJson, 'utf8') > MAX_PLATFORM_META_BYTES) {
    return { ok: false, error: 'platform_meta exceeds 16KB limit.', errors: ['platform_meta exceeds 16KB limit.'] };
  }

  if (rawKeys.length === 0) {
    return { ok: true, normalized: {}, json: '{}' };
  }

  const spec = platform ? getChannelSpec(platform) : null;
  if (platform && !spec) {
    return { ok: false, error: `Unknown platform "${platform}" for platform_meta validation.`, errors: [`Unknown platform "${platform}".`] };
  }

  if (!spec) {
    return { ok: true, normalized: obj, json: initialJson };
  }

  const props = (spec.platformMetaSchema && spec.platformMetaSchema.properties) || {};
  const metaAliases = spec.metaAliases || {};
  const errors = [];
  const normalized = {};

  for (const [rawKey, rawVal] of Object.entries(obj)) {
    if (rawVal === undefined) continue;
    const key = Object.hasOwn(props, rawKey)
      ? rawKey
      : (Object.hasOwn(metaAliases, rawKey) ? metaAliases[rawKey] : null);

    if (!key || !Object.hasOwn(props, key)) {
      errors.push(`Unsupported platform_meta field "${rawKey}" for ${spec.label}.`);
      continue;
    }

    // Allow empty/null optional fields to clear cleanly without storing nulls
    if (rawVal === null || rawVal === '') {
      const rule = props[key];
      if (rule.type === 'string' && Array.isArray(rule.enum) && rule.enum.includes('')) {
        normalized[key] = '';
      }
      continue;
    }

    const rule = props[key];

    if (rule.type === 'string') {
      if (typeof rawVal !== 'string') {
        errors.push(`platform_meta.${key} must be a string.`);
        continue;
      }
      if (CONTROL_CHARS_RE.test(rawVal)) {
        errors.push(`platform_meta.${key} contains disallowed control characters.`);
        continue;
      }
      const trimmed = rawVal.trim();
      if (rule.maxLength && [...trimmed].length > rule.maxLength) {
        errors.push(`platform_meta.${key} exceeds max length of ${rule.maxLength}.`);
        continue;
      }
      if (Array.isArray(rule.enum) && !rule.enum.includes(trimmed)) {
        errors.push(`platform_meta.${key} must be one of: ${rule.enum.filter(Boolean).join(', ')}.`);
        continue;
      }
      if (rule.format === 'uri') {
        const checked = validatePublicHttpsUrl(trimmed, {
          label: `platform_meta.${key}`,
          requireRootPath: false,
          maxLength: rule.maxLength || 2048,
        });
        if (!checked.ok) {
          errors.push(checked.error);
          continue;
        }
        normalized[key] = checked.url;
      } else if (spec.id === 'nostr' && key === 'reply_to') {
        if (!/^[0-9a-fA-F]{64}$/.test(trimmed)) {
          errors.push('platform_meta.reply_to must be a 64-character hex Nostr event ID.');
          continue;
        }
        normalized[key] = trimmed.toLowerCase();
      } else {
        normalized[key] = trimmed;
      }
      continue;
    }

    if (rule.type === 'boolean') {
      if (typeof rawVal !== 'boolean') {
        errors.push(`platform_meta.${key} must be a boolean.`);
        continue;
      }
      normalized[key] = rawVal;
      continue;
    }

    if (rule.type === 'integer') {
      const num = typeof rawVal === 'number'
        ? rawVal
        : (typeof rawVal === 'string' && /^\d+$/.test(rawVal.trim()) ? Number(rawVal.trim()) : NaN);
      if (!Number.isSafeInteger(num)) {
        errors.push(`platform_meta.${key} must be an integer.`);
        continue;
      }
      if (rule.minimum !== undefined && num < rule.minimum) {
        errors.push(`platform_meta.${key} must be >= ${rule.minimum}.`);
        continue;
      }
      if (rule.maximum !== undefined && num > rule.maximum) {
        errors.push(`platform_meta.${key} must be <= ${rule.maximum}.`);
        continue;
      }
      normalized[key] = num;
      continue;
    }

    if (rule.type === 'array') {
      let arr = rawVal;
      if (typeof rawVal === 'string') {
        arr = rawVal.split(',').map((s) => s.trim()).filter(Boolean);
      }
      if (!Array.isArray(arr)) {
        errors.push(`platform_meta.${key} must be an array.`);
        continue;
      }
      if (rule.maxItems !== undefined && arr.length > rule.maxItems) {
        errors.push(`platform_meta.${key} allows at most ${rule.maxItems} items.`);
        continue;
      }
      const itemRule = rule.items || {};
      const cleanedArr = [];
      let itemBad = false;
      for (const item of arr) {
        if (itemRule.type === 'integer') {
          const n = typeof item === 'number'
            ? item
            : (typeof item === 'string' && /^\d+$/.test(item.trim()) ? Number(item.trim()) : NaN);
          if (!Number.isSafeInteger(n) || (itemRule.minimum !== undefined && n < itemRule.minimum)) {
            errors.push(`platform_meta.${key} must contain valid integers.`);
            itemBad = true;
            break;
          }
          cleanedArr.push(n);
        } else if (itemRule.type === 'string') {
          // Support Hashnode tag objects { slug, name } as well as strings
          if (spec.id === 'hashnode' && key === 'tags' && item && typeof item === 'object' && !Array.isArray(item)) {
            const slug = typeof item.slug === 'string' ? item.slug.trim().replace(/^#+/, '').toLowerCase() : '';
            const name = typeof item.name === 'string' && item.name.trim() ? item.name.trim() : slug;
            if (!/^[a-z0-9-]{1,40}$/.test(slug) || CONTROL_CHARS_RE.test(name) || name.length > 64) {
              errors.push('platform_meta.tags entries for Hashnode must have valid slugs.');
              itemBad = true;
              break;
            }
            cleanedArr.push({ slug, name });
          } else if (typeof item === 'string' && !CONTROL_CHARS_RE.test(item) && item.trim()) {
            const s = item.trim();
            if (itemRule.maxLength && [...s].length > itemRule.maxLength) {
              errors.push(`platform_meta.${key} item exceeds max length of ${itemRule.maxLength}.`);
              itemBad = true;
              break;
            }
            if (spec.id === 'nostr' && key === 'relays') {
              const relayCheck = validateNostrRelayUrl(s);
              if (!relayCheck.ok) {
                errors.push(relayCheck.error);
                itemBad = true;
                break;
              }
              cleanedArr.push(relayCheck.url);
            } else {
              cleanedArr.push(s);
            }
          } else {
            errors.push(`platform_meta.${key} must contain non-empty strings.`);
            itemBad = true;
            break;
          }
        }
      }
      if (!itemBad && cleanedArr.length > 0) {
        normalized[key] = cleanedArr;
      }
      continue;
    }

    if (rule.type === 'object') {
      if (!rawVal || typeof rawVal !== 'object' || Array.isArray(rawVal)) {
        errors.push(`platform_meta.${key} must be a JSON object.`);
        continue;
      }
      const subProps = rule.properties || {};
      const cleanedObj = {};
      let subBad = false;
      for (const [subKey, subVal] of Object.entries(rawVal)) {
        if (DANGEROUS_KEYS.has(subKey)) {
          errors.push(`platform_meta.${key} contains forbidden key "${subKey}".`);
          subBad = true;
          break;
        }
        if (subVal === undefined || subVal === null || subVal === '') continue;
        if (!Object.hasOwn(subProps, subKey)) {
          errors.push(`Unsupported field "${subKey}" in platform_meta.${key}.`);
          subBad = true;
          break;
        }
        const subRule = subProps[subKey];
        if (subRule.type === 'string') {
          if (typeof subVal !== 'string' || CONTROL_CHARS_RE.test(subVal)) {
            errors.push(`platform_meta.${key}.${subKey} must be a valid string.`);
            subBad = true;
            break;
          }
          const t = subVal.trim();
          if (subRule.maxLength && [...t].length > subRule.maxLength) {
            errors.push(`platform_meta.${key}.${subKey} exceeds max length of ${subRule.maxLength}.`);
            subBad = true;
            break;
          }
          if (subRule.format === 'uri') {
            const checked = validatePublicHttpsUrl(t, { label: `platform_meta.${key}.${subKey}`, requireRootPath: false, maxLength: subRule.maxLength || 2048 });
            if (!checked.ok) {
              errors.push(checked.error);
              subBad = true;
              break;
            }
            cleanedObj[subKey] = checked.url;
          } else {
            cleanedObj[subKey] = t;
          }
        } else if (subRule.type === 'integer') {
          const n = typeof subVal === 'number'
            ? subVal
            : (typeof subVal === 'string' && /^\d+$/.test(subVal.trim()) ? Number(subVal.trim()) : NaN);
          if (!Number.isSafeInteger(n)
              || (subRule.minimum !== undefined && n < subRule.minimum)
              || (subRule.maximum !== undefined && n > subRule.maximum)) {
            errors.push(`platform_meta.${key}.${subKey} must be a valid integer.`);
            subBad = true;
            break;
          }
          cleanedObj[subKey] = n;
        } else if (subRule.type === 'boolean') {
          if (typeof subVal !== 'boolean') {
            errors.push(`platform_meta.${key}.${subKey} must be a boolean.`);
            subBad = true;
            break;
          }
          cleanedObj[subKey] = subVal;
        }
      }
      if (!subBad && Object.keys(cleanedObj).length > 0) {
        normalized[key] = cleanedObj;
      }
      continue;
    }
  }

  if (errors.length) {
    return { ok: false, error: errors[0], errors };
  }

  const finalJson = JSON.stringify(normalized);
  if (Buffer.byteLength(finalJson, 'utf8') > MAX_PLATFORM_META_BYTES) {
    return { ok: false, error: 'platform_meta exceeds 16KB limit.', errors: ['platform_meta exceeds 16KB limit.'] };
  }
  return { ok: true, normalized, json: finalJson };
}

// Unified Adapter Registry: 22 Phase-4 adapters + Nostr + 10 Tier-1 Direct Publishers
const PHASE4_ADAPTER_FILES = Object.freeze({
  instagram: './adapters/instagram-fb',
  'instagram-standalone': './adapters/instagram-standalone',
  facebook_page: './adapters/facebook-page',
  threads: './adapters/threads',
  linkedin_profile: './adapters/linkedin-personal',
  linkedin_page: './adapters/linkedin-page',
  youtube: './adapters/youtube',
  tiktok: './adapters/tiktok',
  'tiktok-business': './adapters/tiktok-business',
  pinterest: './adapters/pinterest',
  reddit: './adapters/reddit',
  x: './adapters/x-byo',
  gbp: './adapters/gbp',
  tumblr: './adapters/tumblr',
  farcaster: './adapters/farcaster',
  dribbble: './adapters/dribbble',
  twitch: './adapters/twitch',
  kick: './adapters/kick',
  whop: './adapters/whop',
  vk: './adapters/vk',
  mewe: './adapters/mewe',
  moltbook: './adapters/moltbook',
});

const ADAPTER_CACHE = Object.create(null);

function buildDirectPublisherAdapter(spec) {
  if (spec.id === 'nostr') {
    return Object.freeze({
      ...nostrAdapter,
      id: 'nostr',
      name: spec.name,
      label: spec.label,
      tier: spec.tier,
      authMode: spec.authMode,
      editorMode: spec.editorMode,
      maxChars: spec.maxChars,
      platformMetaSchema: spec.platformMetaSchema,
      validateConfig: (cfg) => nostrAdapter.validateNostrConfig(cfg),
      publish: (opts) => nostrAdapter.publishNostr(opts),
    });
  }
  return Object.freeze({
    id: spec.id,
    name: spec.name,
    label: spec.label,
    tier: spec.tier,
    authMode: spec.authMode,
    editorMode: spec.editorMode,
    maxChars: spec.maxChars,
    directSupported: true,
    platformMetaSchema: spec.platformMetaSchema,
    validateConfig: (cfg) => validateDirectPublishConfig(spec.id, cfg),
    publish: (opts = {}) => publishDirectPost({ ...opts, platform: spec.id }),
  });
}

function getAdapter(idOrName) {
  const id = normalizeChannelId(idOrName);
  if (!id) return null;
  if (Object.prototype.hasOwnProperty.call(ADAPTER_CACHE, id)) {
    return ADAPTER_CACHE[id];
  }
  if (Object.hasOwn(PHASE4_ADAPTER_FILES, id)) {
    const loaded = require(PHASE4_ADAPTER_FILES[id]);
    ADAPTER_CACHE[id] = loaded;
    return loaded;
  }
  const spec = CHANNEL_REGISTRY[id];
  if (spec && spec.directSupported) {
    const direct = buildDirectPublisherAdapter(spec);
    ADAPTER_CACHE[id] = direct;
    return direct;
  }
  ADAPTER_CACHE[id] = null;
  return null;
}

function getAdaptersMap() {
  const map = Object.create(null);
  for (const ch of CHANNEL_LIST) {
    const adapter = getAdapter(ch.id);
    if (adapter) {
      map[ch.id] = adapter;
    }
  }
  // Common OAuth provider key aliases expected by oauth-vault & live-analytics
  const providerAliases = {
    facebook: 'facebook_page',
    linkedin: 'linkedin_profile',
    instagram_standalone: 'instagram-standalone',
    tiktok_business: 'tiktok-business',
    'x-byo': 'x',
  };
  for (const [alias, canonical] of Object.entries(providerAliases)) {
    if (map[canonical]) map[alias] = map[canonical];
  }
  Object.defineProperty(map, 'get', {
    value: (key) => getAdapter(key),
    enumerable: false,
  });
  return map;
}

module.exports = {
  CHANNEL_REGISTRY,
  CHANNEL_LIST,
  PLATFORM_IDS,
  PLATFORM_NAMES,
  PLATFORM_LIMITS,
  DIRECT_TIER1_IDS,
  CREATION_METHODS,
  MAX_PLATFORM_META_BYTES,
  PHASE4_ADAPTER_FILES,
  getChannelSpec,
  normalizeChannelId,
  normalizePlatformName,
  getCatalogPayload,
  validatePlatformMeta,
  getAdapter,
  getAdaptersMap,
};
