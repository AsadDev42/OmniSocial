## Context

OmniSocial already combines browser-local data and optional backend workspaces. WhatsApp remains a separately authenticated single-owner tool. Growth features require verified workspace identity and capability boundaries.

## Goals / Non-Goals

Complete one flow at a time with persisted outcomes; no empty destinations, live calls or spend by implication. Keep the existing logo and marketing site.

## Decisions

- Introduce a workspace contact timeline and normalized provider IDs before surfacing shared inbox/AI actions. Scope data and authorization at every API, including webhooks, retry and assignment.
- Store accepted competitor profiles, public observation time windows, citations and provenance as distinct data. An account connection may trigger discovery; it never grants access to competitors' private metrics or enables external contact.
- Keep published site versions immutable, preview code on a separate origin with no tenant credentials, and require publish permission and verified domain ownership.
- Keep customer contact and paid spend off by default. Pending action, accepted provider state and verified delivery are distinct. Track approval, budget, opt-in, opt-out, disclosure, human override and audit history as applicable.

## Risks / Trade-offs

Provider-specific capabilities, pricing, terms and regional requirements can block a journey despite working UI. Use a platform capability matrix, fixtures and separately approved staging tests; never simulate production availability.
