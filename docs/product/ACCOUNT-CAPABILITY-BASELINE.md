# Account capability baseline — chunk 14

17 December 2026, source at `006cff8` / app r206. Owner scope is the full union of the ten competitor account types and all existing OmniSocial destinations; see [sources and missing account types](COMPETITOR-OPERATIONS.md#expanded-destination-coverage-for-chunk-14). This is the initial app-versus-backend inventory against which implementation is tested, not a list of connected or shipping providers.

## Counts and reading rules

- **37 front-end catalog entries, 37 backend registry entries, 37 matched by display name.** This says nothing about permission, a user's account, post format, plan or runtime configuration. **22** registry entries have an adapter file. Those files are not equivalent to main scheduler dispatch.
- The main scheduled-publish path lists **11 direct** and **16 BulkPublish** catalog entries, with **4 overlapping**. Therefore **23** appear in at least one source mapping, and **14** in neither. Even mapped routes can legitimately fall back to manual or reject a payload by account, format, approval, capability or provider response. Native OAuth record IDs do not prove this dispatch route can use them.
- Auth mode is registry metadata, not permission. WhatsApp messaging uses its separate companion path; reviews, DMs and social analytics each need their own exact capability. No provider test or data access was performed for this inventory.

| OmniSocial catalog entry | Registry setup mode | Native adapter file declared | Main scheduler matching source branch |
|---|---|---|---|
| Instagram | oauth2 | adapter file | BulkPublish |
| Facebook Page | oauth2 | adapter file | BulkPublish |
| Facebook Group | manual | — | no mapped dispatch |
| LinkedIn Profile | oauth2 | adapter file | BulkPublish |
| LinkedIn Page | oauth2 | adapter file | BulkPublish |
| YouTube | oauth2 | adapter file | BulkPublish |
| TikTok | oauth2 | adapter file | BulkPublish |
| X (Twitter) | manual | adapter file | BulkPublish |
| Threads | oauth2 | adapter file | BulkPublish |
| Pinterest | oauth2 | adapter file | BulkPublish |
| Snapchat | aggregator | — | BulkPublish |
| WhatsApp Business | manual | — | no mapped dispatch |
| Telegram Channel | direct | — | direct / BulkPublish |
| Discord | direct | — | direct / BulkPublish |
| Reddit | oauth2 | adapter file | no mapped dispatch |
| Google Business Profile | oauth2 | adapter file | BulkPublish |
| Bluesky | direct | — | direct / BulkPublish |
| Mastodon | direct | — | direct / BulkPublish |
| Tumblr | oauth2 | adapter file | BulkPublish |
| WordPress | direct | — | direct |
| Dev.to | direct | — | direct |
| Hashnode | direct | — | direct |
| Listmonk | direct | — | direct |
| Slack | direct | — | direct |
| Lemmy | direct | — | direct |
| Medium | manual | — | no mapped dispatch |
| Nostr | direct | — | direct |
| Instagram Standalone | oauth2 | adapter file | no mapped dispatch |
| TikTok Business | oauth2 | adapter file | no mapped dispatch |
| Farcaster | web3_signer | adapter file | no mapped dispatch |
| Dribbble | oauth2 | adapter file | no mapped dispatch |
| Twitch | oauth2 | adapter file | no mapped dispatch |
| Kick | oauth2 | adapter file | no mapped dispatch |
| Whop | oauth2 | adapter file | no mapped dispatch |
| VK | oauth2 | adapter file | no mapped dispatch |
| MeWe | oauth2 | adapter file | no mapped dispatch |
| Moltbook | agent_claim | adapter file | no mapped dispatch |

## Operational acceptance after this inventory

1. Connection identity: exact workspace, account and provider slug. Signup/login/return cannot switch brands or create implicit credentials. Treat connected, paused, expired, unauthorized and manually planned as distinct.
2. Exact operation eligibility: connection, publish, read DM, reply, read/comment/review moderation, and account/post analytics each get a separate supported/blocked reason. A provider requiring separate permissions cannot inherit publishing access.
3. Delivery: validate exact post revision/media/thread/parent, pause and role settings before contact, then verify a provider receipt. An unsupported route remains labelled manual; never send a thread continuation as a standalone substitute. Keep “not configured” distinct from “unavailable by provider design”.
4. Add account types missing from the inventory as explicit jobs with a source, plan limit and completion test before broadening the UI. Existing working paths are not removed when new capabilities are added.

Sources in current tree: `app.js` PLATFORM_DEFS, `backend/src/channels/registry.js` CHANNEL_LIST and PHASE4_ADAPTER_FILES, `backend/src/direct-publishers.js` SUPPORTED_DIRECT_PLATFORMS and aliases, `backend/src/scheduler.js` BULKPUBLISH_PLATFORMS and dispatch guard. Counts are generated from these literals and lookups, not from marketing labels.
