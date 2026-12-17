# Verify native Instagram Login token lifetime

Current reality: the native code exchange grants a short-lived token and verifies the exact professional account. Account labels must never suggest automatic renewal until that path is implemented and proven.

1. Verify the short-lived credential's app-scoped subject and exact professional account first, preserving the already documented scopes and workspace.
2. For the signed-in manager flow only, ask the fixed [Meta server-to-server token endpoint](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/business-login#long-lived) to extend it. Never send the secret or provider response to a browser or logs. Do not follow redirects.
3. Only replace the short token with a new credential if the returned type, expiry, app-scoped and professional subjects all match the documented contract. If the extension is unavailable keep the verified short token and its real expiry. If a new token's identity is missing or incompatible, refuse the replacement and leave the previously saved connection unchanged.
4. Recheck role and existing connection revision before writing. A concurrent disconnect or reconnect must take precedence. Test protected credentials, exact expiry, outage fallback and revoked authority.
5. Native refresh and automated renewal need separate lifecycle proof (Meta requires a valid long-lived token at least 24 hours old); neither is part of this change. Linked Instagram, public client connect, Inbox and design assets are unaffected.

Manager handoff: the native consent callback can only return to the same allowlisted OmniSocial app origin and its Connections entry. The browser removes the callback marker and loads the actual saved connections; the URL is not proof of connection. The native Reconnect action carries the exact existing connection ID and the grants the workspace already holds. No token is attached to the return URL. Cancellation handling and the renewal lifecycle stay separate.
