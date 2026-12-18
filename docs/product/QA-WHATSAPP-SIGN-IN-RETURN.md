# WhatsApp returns to its inbox after sign-in

**Before:** opening sign-in from WhatsApp showed generic Settings. The browser had no return destination and the user had to navigate back manually. The new test failed on that heading with the baseline build.

**Now:** the existing button opens **Sign in for WhatsApp**, focuses the sign-in field and returns to the workspace conversation view after successful authentication. A failed sign-in stays on Settings and never reads the Inbox. The shadcn/ui component, WhatsApp route, workspace picker and local practice remain unchanged.

**QA:** the browser test uses two disposable local servers and checks four owner/editor/viewer journeys at 390/1440px, failed sign-in then retry, exact workspace, synthetic conversation on the authorized side, no practice data or third-party traffic, and reload. A viewer is still denied. The adjacent empty-workspace test is separate.

**Differential security review:** one fixed UI destination and a service-worker version changed. Route arguments are constant, not a query/URL from a user. Settings and login still use their existing server confirmation, session checks, role filters and post-login return. The test covers failed authentication and unauthorized role access; the browser has no credentials or provider data before sign-in. No endpoint, input parser, dependency lock, secret handling, or authorization rule changed. Repository secret/CSP checks ran; no extra fuzz/production probes were needed for this route-only diff. No hosted-provider acceptance is claimed.
