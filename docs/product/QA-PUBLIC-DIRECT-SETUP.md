# Public directory: direct channel setup

**Baseline**: main `b8a84fb`. A visitor on a small phone could search the Platforms directory for Slack and see the account's server requirement, but the matching result had no route to its setup. The generic Publishing guide asked the visitor to use a provider authorization screen. Slack's direct route uses a channel webhook in the existing Connections screen, not an account label or external provider authorization.

**Change**: One shared link in the additional server routes group goes to the exact Direct Connect guidance. The guide links to Connections, explains the signed-in server and workspace admin/owner boundary, and keeps the manual fallback visible. There is no new appointment, provider credential collection in marketing, connector, or automatic request. No scheduled sending or live capability was verified.

**Proof**:
- Ten marketing page URLs returned HTTP 200. Local HTML audit found 15 unique linked local page targets and no missing linked file or static anchor across those ten source files; app hash routes were treated separately.
- Baseline Chromium test reproduced the missing setup link in filtered Slack results. On the candidate, touch/keyboard flows at 320, 861, and 1440px reached the guide, Connections with Slack marked Server needed, Settings, and back again, with all external/API requests rejected and none attempted.
- At 320px with JavaScript disabled and reduced motion, the native directory anchor, guide section, and manual fallback worked. Direct setup OpenSpec passed strict validation. Existing publishing guide anchors, directory count and filtering, appearance, brand assets, app, backend and stored state did not change.

Repeat: `CHROMIUM_PATH=/path/to/chromium python scripts/qa_website_channel_setup.py`.
