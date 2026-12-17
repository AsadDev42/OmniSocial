# @omnisocial/sdk

Zero-dependency Node.js SDK for the OmniSocial Public REST API v1, Streamable HTTP MCP, and HMAC-SHA256 webhook verification.

## Quickstart

```js
const { OmniSocialClient, verifyWebhookSignature } = require('@omnisocial/sdk');

const client = new OmniSocialClient({
  baseUrl: 'http://127.0.0.1:3000',
  apiKey: process.env.OMNI_API_KEY, // omni_live_...
});

const catalog = await client.listChannels();
const post = await client.createPost({
  platform: 'Bluesky',
  text: 'Shipping OmniSocial Public API v1 with Ed25519 trust governance.',
  status: 'draft',
});
```

## Webhook Verification

```js
const check = verifyWebhookSignature(
  process.env.OMNI_WEBHOOK_SECRET,
  req.headers['x-omni-signature-256'],
  rawBodyString
);
if (!check.valid) return res.status(401).end();
```
