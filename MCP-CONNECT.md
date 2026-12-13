# Optional publishing setup

The default browser app prepares posts for manual publication. Direct publishing requires a configured OmniSocial backend and a provider that supports the exact account and post type. There is no guarantee that every platform option in the Composer can publish directly.

1. Follow [backend setup](BACKEND.md).
2. Check the provider’s current support and costs before selecting it. Use the connect screen for the exact account, not merely a matching platform.
3. Keep credentials in private server configuration. Never commit them to Git, put them in the public app, or store them in the tracked MCP configuration. See [MCP setup](MCP-SETUP.md) and the sample server environment file.
4. Confirm delivery on the original provider before treating the integration as working. If a delivery outcome is unknown, check the original record before retrying to avoid duplicate publication.

Facebook Groups use manual handoff. WhatsApp Business is a [separate conversation workflow](WHATSAPP-TOOL.md). The normal inbox records messages and replies manually.

Local scheduler and test provider fixtures do not prove real-account delivery. The current QA run did not use live social credentials.
