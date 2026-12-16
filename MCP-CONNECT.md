# Optional publishing setup

The default browser app prepares posts for manual publication. Automatic publishing requires a configured OmniSocial backend and a supported connection for the exact account and post type. There is no guarantee that every platform option in the Composer can publish directly.

1. Follow [backend setup](BACKEND.md).
2. Check the provider’s current support and costs before selecting it. Use the connect screen for the exact account, not merely a matching platform.
3. Keep credentials in private server configuration. Never commit them to Git, put them in the public app, or store them in the tracked MCP configuration. See [MCP setup](MCP-SETUP.md) and the sample server environment file.
4. Confirm delivery on the original provider before treating the integration as working. If a delivery outcome is unknown, check the original record before retrying to avoid duplicate publication.

## Which provider route is available?

Documentation checked December 16, 2026. The limits below are the providers’ published terms, not limits of OmniSocial's browser planner. Click through before relying on them.

| Provider | OmniSocial route | Published free scope |
| --- | --- | --- |
| **BulkPublish** | Built-in scheduler provider adapter. Requires a supported post type, a server-configured key tied to the correct owner, and the exact verified channel. The provider's own hosted MCP is a separate way to use BulkPublish. | [Free plan](https://www.bulkpublish.com/pricing/): 3 accounts, one per platform; 1 publishing post per day excluding X; 3 scheduled posts in the provider queue; 10 API requests per day. X publishing requires pay-as-you-go credits on Free. The Free plan does not include comment replies or a social inbox. |
| **Upload-Post** | External MCP option, not a fallback for OmniSocial’s publishing scheduler. Its operating [API documentation](https://docs.upload-post.com/api/overview/) marks Reddit publishing unavailable, even though the pricing page still lists Reddit. | [Free plan](https://www.upload-post.com/pricing/): 2 profiles and 10 uploads per month; TikTok publishing is excluded. Its [WhatsApp route](https://docs.upload-post.com/api/whatsapp-dms) is for messages and templates, not feed posts. |
| **PostFast** | External MCP option, not a fallback for OmniSocial’s publishing scheduler. Its [Facebook route](https://postfa.st/mcp/facebook) publishes to Pages, not Groups. | [Pricing](https://postfa.st/pricing) and [API/MCP access](https://help.postfa.st/publishing-scheduling/use-the-postfast-api-and-mcp-server): paid plans with a 7-day trial, not a permanent free plan. |

- **Facebook Groups and Reddit:** prepare the draft and publish manually. Meta removed the [Facebook Groups API publishing permission](https://developers.facebook.com/documentation/development/graph-api/changelog/version19.0#groups-api). Do not substitute Facebook Page authorization for a Group.
- **WhatsApp Business:** a [separate conversation workflow](WHATSAPP-TOOL.md), not a feed destination. The [24-hour customer service window](https://business.whatsapp.com/policy/) controls whether a regular reply is allowed, not whether it is free. Meta’s [current pricing](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing/) describes a monthly service-message allowance per business number since October 1, 2026, and when fees or delivery limits apply. Approved templates, opt-in, and any charges need separate checks; a local preview is not approval, quota, or delivery evidence.
- **Manual Inbox:** only records messages and replies you log. Adding any external MCP does not connect this inbox or make a local message a live one.

## What would verify live delivery?

- **BulkPublish:** first pass the backend’s persistent-storage and workspace-permission checks on isolated staging. Use one authorized non-client test channel and a known supported format within the published free limits; keep credentials in private server settings. Verify the exact owner, provider channel ID and account before enabling a single approved test submission. Check the actual destination and provider receipt before recording delivery or trying again.
- **Upload-Post or PostFast:** an authorized provider-side test would verify only that external MCP. OmniSocial needs its own scheduler adapter for either provider before either can be called an in-app fallback. Stop if an active paid plan, credits, or an unavailable platform are required.
- **WhatsApp:** an isolated companion and authorized Meta test number, a verified inbound timestamp, a consenting test recipient, and confirmed billing and reply eligibility are prerequisites. A status page, local reply, or provider dashboard screenshot does not prove a delivered message.

Local scheduler and test provider fixtures do not prove real-account delivery. The current QA run did not use live social credentials.
