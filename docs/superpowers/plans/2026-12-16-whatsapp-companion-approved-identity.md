# Approved WhatsApp companion identity implementation plan

> **For agentic workers:** Use Superpowers executing-plans and track each check below. The OpenSpec change defines the acceptance contract.

**Goal:** Carry the one missing companion-branding change from historical PR #4 onto current main without reinstating its old marketing pages, styles or assets.

**Architecture:** Keep the existing React BrandMark shared by sign-in and sidebar. Bundle byte-identical copies from the frozen repository assets so the companion's existing standalone Docker context and Vite production prefix both work. Use the companion's existing neutral surface and preserve the product label, page controls and behavior.

**Spec:** [whatsapp-companion-approved-identity](../../../openspec/changes/whatsapp-companion-approved-identity/proposal.md).

- [ ] Add a frozen-asset check. Prove it fails against current main before the companion files exist.
- [ ] Copy the approved dark mark and favicon. Reference them in the shared BrandMark and companion document, keeping the same footprint and using the existing base path.
- [ ] Build the workspaces. Use the built dashboard under the normal prefix and at its own root to check the icon, favicon, sign-in, Inbox navigation and logout with fixture data. Recheck the main app's frozen logo, marketing pages and manifests.
