# Human touch

Status: Design direction and review criteria only. Apply after the module's core job is usable. Do not let a craft pass delay fixing a missing Upload button or a broken provider flow.

## Where consistency ends and character starts

Keep typography roles, spacing, focus, keyboard and touch behavior, status semantics, and repeated actions consistent. A Save button should mean the same thing everywhere. Allow variety in real thumbnails, editorial examples, content layout suited to the job, and useful empty-state guidance. Use the existing Graphite surfaces and violet accent; skip random offsets, fake metrics, ornamental badges, and stock “AI dashboard” embellishments. Keep the owner's approved rounded L+dot logo and matching theme-aware favicons consistent across the app, marketing site, and support pages, and leave the marketing site's copy and layout untouched unless the owner approves changes.

## Pinterest: what to borrow and what to leave

- [Discover ideas on Pinterest](https://help.pinterest.com/en/article/discover-ideas-on-pinterest): it moves from broad queries to plain-language refinements. Inference for OmniSocial: let search begin with the user's own terms, then offer useful optional filters such as Posts, Accounts and Conversations. No recommendation label without an actual source or relevance rule.
- [Interact with Pins](https://help.pinterest.com/en/article/interact-with-pins) and [Create a board section](https://help.pinterest.com/en/article/create-a-board-section): ordinary verbs such as Save and Move make outcomes easy to predict. Inference for OmniSocial: put the next real action where the work is and name the object when the verb alone is ambiguous. Don't copy Pinterest branding, card layouts, or masonry.

These references describe Pinterest's documented workflows, not an audit of a signed-in Pinterest account.

| Surface | Prefer | Avoid |
|---|---|---|
| Compose, incomplete Reel | “Add a video to schedule this Reel.” / “Upload video” | “Content validation failed.” |
| Planner, draft saved | “Draft saved” | “Publishing workflow initiated” |
| Account recovery | “Reconnect Instagram to publish as @handle.” | “Unlock your connection” |
| Inbox, only if the human handoff works | “Take over” / “Resume automation” | “Activate human mode” |
| Analytics with no source data | “No data yet. Connect an account or add a manual record.” | Empty charts with invented numbers |

Examples are proposed wording, not claims that every underlying hosted action has shipped.

## `/humanizer` natural copy standard

Grounded in `blader/humanizer` and Wikipedia's *Signs of AI writing*, every label, helper line, empty state, toast, and product doc should read like plain, grounded human English:

- **Cut AI filler and hype:** Avoid stiff or generic phrasing such as *seamlessly*, *leverage*, *unlock*, *elevate*, *streamline*, *comprehensive*, *robust*, *empower*, *delve*, *effortlessly*, or *actionable insights*. Say directly what the control does.
- **Drop robotic structures:** Cut *not-X-but-Y* contrasts, forced rule-of-three lists, staged openers and closers, and excessive em-dashes.
- **Keep it short and natural:** Use everyday verbs and natural contractions (*don't*, *you're*, *isn't*) where they read better.
- **Skip visual noise in copy:** No exclamation marks (`!`), no emojis in UI chrome, and no trailing periods on short buttons or labels.
- **Tell the truth about state:** State plainly when something stays in this browser vs. when a hosted connection is active. Show `—` for missing numbers instead of `0`. Never imply that *Ready* means *Published*.
- **Respect locked contracts:** Never rename DOM IDs, localStorage keys, CSS classes, or exact status strings checked by automated tests during a copy pass.
- **4-step check:** Mark AI tells -> Draft a plain rewrite keeping every fact -> Check no facts or contracts were lost -> Refine.

## Voice and sound

**Status (Dec 15): Still ON HOLD per the Dec 14 owner decision.** Unpausing a local `$0` Voice Lab waits for the owner's `/grill-me` confirmation. Do not connect a paid provider, start a subscription, or ship audio or phone-agent code in the current batch. ElevenLabs remains an illustrative example for later discussion, not a selected provider.

- **Uploaded recordings:** retain natural breaths, pauses and room tone unless the creator opts into cleanup; preview the result and keep the original. Don't automatically flatten delivery or scrub every trace of the setting.
- **Generated creative exports:** default to clean, intelligible speech. Consider a separate, reversible, opt-in ambience layer only when the creator intends a setting. A parked-car scene might use a little enclosed reflection and distant traffic; an outdoor scene might use quiet birds or street sound. Preview and bypass the treatment. Do not fake an actual location, live recording, or human speaker.
- **Customer calls and Inbox:** use clear speech, natural phrasing, reasonable pauses, and real interruption/handoff behavior. No simulated ambience, fake human cues, voice impersonation, or suppression of AI disclosure. Keep agent identification, consent and opt-out in the applicable flows.

## Two-Layer QA standard and review order

Every feature wave and release goes through **two separate QA layers** — passing one never waives the other:

1. **Product QA (real owner flows first):** Walk the real job from its visible starting button to completion and reload (`Compose`, `Queue`, `Calendar`, `Accounts`, `WhatsApp`, `Contacts`, `Competitors`, `Sites & Funnels`, `Campaigns & AI`, `Team`, `Library`, `Settings`). Confirm every core button is present, forms save and reopen cleanly, empty and error states make sense, and local vs. hosted status is honest.
2. **Technical QA (design, code, and contracts):** Check shared tokens, 4px spacing rhythm, dark/light contrast (`>= 4.5:1`), strict CSP (zero inline `style=`/`on*=`/`<style>`/`<script>`), DOM/API/storage contracts, security and secrets hygiene, keyboard focus, reduced motion, forced colors, and responsive layouts (`320px`–`1440px` plus `200%` zoom).

Review copy, creative texture, and accessible interactions on real screens once the core journey works. Record Product QA and Technical QA verdicts separately in [QA](QA.md), and reject any flourish that slows the job down, hides a state, or blurs clarity.
