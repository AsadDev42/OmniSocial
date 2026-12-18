# Assistant, support and narrow-screen workflows

## What changed from r336
- A visible Assistant destination on mobile and desktop uses the existing private Copilot records. Exact shortcuts such as `Open Calendar` and `Open Support` go to the real screens or dialog, without making a model request. Free conversation uses an updated workspace server and Ollama running on that server's loopback interface. Other AI features are not reconfigured. The old global Copilot button is gone; the drafting tools remain in Compose and their approval cards in Queue and AI Studio.
- Optional Compose handoff operates on the open, same-workspace new draft only. Append/replace is explicit and doesn't change first comment, account, status, dates or other post fields. Existing posting, sending and approval steps cannot be bypassed by model text.
- The previously hidden Support desk is now fixed in the sidebar footer (Workspace in mobile More), with one canonical dialog. Without sign-in the guide is available but no record is submitted. A staff reply requires an operator configured on the server.
- At 320 px, Campaigns originally showed only the first few tool labels of a 901 px strip. The same controls now wrap into view. Removed the default signed-out storage badge from the sidebar and profile while retaining actionable sign-in and sync instructions.

## Later hosting and verification
- Run an installed Ollama model reachable at `http://127.0.0.1:11434` from the server process. An operator can select the installed model with `OMNI_OLLAMA_MODEL` and loopback address with `OMNI_OLLAMA_URL`. A separate container network address is not loopback. The model is never called directly by the browser, and the chat action doesn't fall back to cloud providers.
- The GitHub Pages app does not run inference or host support records. A real model on the chosen production host, production staff settings and provider publishing, inbox, WhatsApp and analytics are separate acceptance checks. Do not treat controlled model responses or disposable staff records as proof of those live services.
- Full conversational execution is not shipped: Assistant can open real destinations and prepare text for Compose but cannot operate social accounts, schedule, publish or send automatically.

## Visual and journey review

At 390 and 1440 CSS pixels, reviewed the signed-out layout, the sidebar and mobile More entries, the real Support dialog, and its return on close. The review identified duplicate Copilot header chrome and a Support launcher low in the rail. Removed the header duplicate, pinned Support in the sidebar footer, and named the signed-out Assistant action “Find a screen” rather than implying a connected chat.
