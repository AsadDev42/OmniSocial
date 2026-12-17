# WhatsApp rule runner: first staged rule

**Specification only.** Workspace drafts and the local preview are not an automation runner. No new simulator, provider request, live toggle or companion setting change in this slice.

## First staged rule

Match one exact, customer-initiated text keyword such as **SUPPORT HOURS** after whitespace trimming and case-folding. Use one manager-approved static hours reply with a monitored human handoff. No substring matching, AI, voice, attachments, templates, first-contact messaging, scheduled follow-up, or away trigger. Default OFF. Stage capture records outcomes without invoking the network adapter; a later provider test requires separate authorization covering the exact installation, number, recipient set and text.

## Existing route and confirmed gaps

- **whatsapp.routes.ts** verifies the webhook signature, but **webhook-parser.ts** omits the business account entry ID and destination phone-number ID from normalized inbound and status events. A valid app signature does not prove the event targets the configured number.
- **inbox.service.ts** stores and deduplicates incoming message IDs, respects human takeover, and uses a per-conversation in-process deferred hook. The hook is not durable across a process restart and there is no rule attempt journal.
- **app.ts** tries Checkout before AI. **checkout.flow.ts** currently treats STOP in an active cart as a shopping cancellation and sends a reply, not a durable opt-out. **assistant.ts** has coverage, draft mode and takeover checks; **order-actions.ts** and Checkout can still send automatically via separate paths.
- **omni-inbox.routes.ts** protects the internal interface with the configured service key and exact workspace and installation headers. That does not attest number ownership, consent or delivery. Draft writes must remain inert.

## Seven engineering gates

1. **Exact ingress.** Preserve signature verification over raw webhook bytes. Carry the trusted business account ID and target phone-number ID on inbound and status events. Match the server-owned workspace, installation generation, account and number tuple before changing runner state. Reject missing, wrong or malformed identity and implausible times. Do not substitute receipt time, the browser clock, or a last outbound date for the provider's inbound time.
2. **Durable inbox and worker.** In one transaction, persist the scoped inbound provider message ID and first pending work record. Use a unique inbound-event key and another unique attempt/decision key, with CAS claiming across workers. Acknowledge after commit, not after dispatch. After restart resume only safely unclaimed work. Duplicate webhook, parallel test worker and restart must never produce two decisions or auto-resends for the same event.
3. **Suppress first.** Persist recognized STOP and verified external opt-outs before Checkout, keyword or AI reply decisions, even if a human has taken over. STOP cannot launch a cart confirmation, AI reply or rule. Require current, account- and purpose-scoped consent with provenance and revocation status; do not infer opt-in from a contact record, an incoming message, or START alone. Until Checkout, AI and automatic order messages share this suppression gate, keep those other auto-send paths disabled in the isolated test deployment.
4. **One reply owner.** Respect active or consumed Checkout routes. Evaluate the approved exact keyword only when Checkout did not consume the text. On a match, claim the event for the rule and suppress AI for that event. A non-match follows existing routes subject to the same suppression and takeover policy. A blocked or unknown rule dispatch must not fall through to a second sender.
5. **Draft is not armed.** Separate draft from approved immutable revision and staged arm. Require a current validated exact binding, persisted safety state, a manager-approved rule revision, explicit test allowlist and a scoped kill switch. An updated, paused, unapproved or rebound rule invalidates pending work. No historical backfill, default auto-arm, or production mode.
6. **Final send gate and truthful receipts.** At the durable dispatch claim, re-read membership/authorization, rule revision, pause, takeover, opt-out/consent version, exact account, recipient allowlist, budget and verified newest inbound time. Require strictly less than 24 hours for free-form text; 24h exactly or unknown blocks. Outside the window show template-required; V1 has no template sender. A later scope must verify the exact account's approved template ID, language, purpose, consent and applicable fees. Changes committed before dispatch claim cancel; after handoff, do not promise recall. Transition distinctly through captured, dispatching, provider accepted, delivered/read, failed and unknown. A possible provider handoff without a receipt is held for reconciliation; no blind retry and no invented exactly-once guarantee.
7. **Prove it in stage.** Synthetic fixtures only at first. Cover default OFF, wrong account/installation/number/signature, missing consent, STOP during Checkout, pause and takeover, stale revision, dead worker recovery, 24h boundary, template/media denial, reply ownership, duplicate queue claims, and late or ambiguous receipts. Capture mode records zero network sends. Report not verified until a separately authorized test installation demonstrates its own handshake and receipt handling.

## Three owner approvals, only when needed

1. Approve the exact keyword, static service text, and real monitored human handoff route for the stage; synthetic fixture copy needs no decision.
2. For a real provider test, identify the isolated test installation/number and explicitly consenting owner-controlled recipients. Use protected server settings, not chat or Git, for credentials. No client records or paid provider test assumed.
3. Authorize any actual send separately with that exact account, recipients, approved revision and constraints. A successful stage capture never promotes itself to live.

[WhatsApp Business Messaging Policy](https://business.whatsapp.com/policy) supports opt-in/opt-out, the 24-hour free-form limit, approved templates outside it, and human escalation. The draft and staging restrictions here are deliberately stricter implementation choices, not proof of external readiness.
