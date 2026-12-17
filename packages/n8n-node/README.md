# n8n-nodes-omnisocial

Official OmniSocial connector templates for **n8n**, **Make.com**, and **Zapier**, built against Public REST API v1 (`/api/v1/*`) and HMAC-SHA256 signed outbound webhooks.

## Authentication

Create a scoped workspace API key (`omni_live_...`) inside OmniSocial **Campaigns → AI Agents & MCP Hub** (or `POST /api/api-keys`) and pass it as:

```http
Authorization: Bearer omni_live_...
```

## Webhook Verification

Every outbound webhook from OmniSocial includes:
- `X-Omni-Event`: `post.published | post.failed | post.review_requested | post.approved | rss.item_imported | agent.trust_alert`
- `X-Omni-Delivery`: unique delivery ID
- `X-Omni-Signature-256`: `t=<unix_ts>,v1=<hex_hmac_sha256>`

Verify using `verifyOmniWebhook(secret, req.headers['x-omni-signature-256'], rawBody)`.
