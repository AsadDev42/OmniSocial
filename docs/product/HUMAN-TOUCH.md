# Human touch

Status: Design direction and review criteria only. Apply after the module's core job is usable. Do not let a craft pass delay fixing a missing Upload button or a broken provider flow.

## Where consistency ends and character starts

Keep typography roles, spacing, focus, keyboard and touch behavior, status semantics, and repeated actions consistent. A Save button should mean the same thing everywhere. Allow variety in genuine thumbnails, editorial examples, content layout according to the job, and useful empty-state guidance. Use existing neutral surfaces and violet accent; do not add random offsets, fake metrics, ornamental badges, or stock “AI dashboard” embellishments. Keep the approved logo and public website unchanged.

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

Examples are proposed wording, not claims that the underlying actions have shipped.

## Voice and sound

**Deferred by the owner (Dec 14).** The notes below preserve the direction for later review. Do not implement audio or connect a provider in the current batch. ElevenLabs was an example, not a selected or configured provider.

- **Uploaded recordings:** retain natural breaths, pauses and room tone unless the creator opts into cleanup; preview the result and keep the original. Don't automatically flatten delivery or scrub every trace of the setting.
- **Generated creative exports:** default to clean, intelligible speech. Consider a separate, reversible, opt-in ambience layer only when the creator intends a setting. A parked-car scene might use a little enclosed reflection and distant traffic; an outdoor scene might use quiet birds or street sound. Preview and bypass the treatment. Do not fake an actual location, live recording, or human speaker.
- **Customer calls and Inbox:** use clear speech, natural phrasing, reasonable pauses, and real interruption/handoff behavior. No simulated ambience, fake human cues, voice impersonation, or suppression of AI disclosure. Keep agent identification, consent and opt-out in the applicable flows.

## Review order

First verify the core journey and data. Then review a small set of real screens and one end-to-end journey for copy, creative texture, accessible interactions and truthful status. Record the result separately from automated checks in [QA](QA.md). Reject any flourish that makes the job slower, obscures a state, or reduces clarity.
