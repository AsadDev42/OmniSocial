# OmniSocial Complete Data Model (Verified Against `backend/src/db.js` & Browser Storage)

> Every table, column, and storage key below was verified directly from disk (`openDb(':memory:')` on `backend/src/db.js`, `app.js`, and `PROGRESS.md`).
> Visual ER diagram: [`docs/product/diagrams/database-er.drawio`](../../../docs/product/diagrams/database-er.drawio).

## 1. Website Three.js 3D Stage State (Client-Only, Ephemeral)

No persistence, cookies, `localStorage` writes, or API calls are created by the Three.js website stage.

| Field | Type | Allowed Values / Range | Source |
| --- | --- | --- | --- |
| `mode` | `enum` | `'calendar' \| 'channels' \| 'queue' \| 'outreach'` | DOM mode selector buttons (`aria-pressed`) |
| `paused` | `boolean` | `true \| false` | Initialized from `matchMedia('(prefers-reduced-motion: reduce)').matches`; toggled by `#studio-3d-toggle` |
| `theme` | `enum` | `'light' \| 'dark'` | Observed live from `document.documentElement.dataset.theme` |
| `inView` | `boolean` | `true \| false` | `IntersectionObserver` (`threshold: 0.05`) |
| `orbitYaw` / `orbitPitch` | `number` | Yaw `[-0.95, 0.95] rad`, Pitch `[-0.34, 0.36] rad` | Damped pointer drag (`pointerdown` → `pointermove`) |
| `webglStatus` | `enum` | `'active' \| 'fallback' \| 'context-lost'` | WebGL feature check + `webglcontextlost` listener |

## 2. Browser Local-First Storage (`index.html` — Unchanged)

| Store | Keys | Purpose & Boundary |
| --- | --- | --- |
| `localStorage` (Core Planner) | `sm-posts`, `sm-accounts`, `sm-stats`, `sm-outreach`, `sm-inbox`, `sm-library`, `sm-bio` | Local planner records, exported/imported via Settings JSON backup |
| `localStorage` (Extended Modules) | `sm-contacts`, `sm-competitors`, `sm-competitors-meta`, `sm-sites`, `sm-campaigns`, `sm-ai-dm`, `sm-wa-local-threads`, `sm-wa-saved-replies`, `sm-wa-thread-meta`, `sm-media-library`, `sm-ideas`, `sm-signatures`, `sm-streak-goal` | CRM, Competitors, Sites/Funnels, Campaigns/AI, Local WA sandbox, Media metadata, Ideas — tracked in `localDataTotal()` |
| `localStorage` (Theme) | `sm-theme-version` (`"2"`), `sm-theme` (`"light" \| "dark"`) | White-first default; synced across app & public site by `theme.js` |
| IndexedDB / OPFS | `omnisocial-media-v1` (up to `100 MB`) | Full-resolution local media binaries; device-local only, excluded from JSON backup |

## 3. Backend SQLite WAL Schema (25 Verified Tables in `backend/src/db.js` — Unchanged)

### Identity, Workspaces & Audit
- **`users` (13 cols):** `id*`, `email`, `password_hash`, `name`, `created_at`, `updated_at`, `token_version`, `email_verified_at`, `verify_token_hash`, `verify_expires_at`, `reset_token_hash`, `reset_expires_at`, `sync_version`
- **`workspaces` (5 cols):** `id*`, `name`, `owner_id -> users.id`, `created_at`, `updated_at`
- **`workspace_members` (13 cols):** `id*`, `workspace_id -> workspaces.id`, `user_id -> users.id`, `email`, `role`, `status`, `invite_token_hash`, `invited_by -> users.id`, `created_at`, `accepted_at`, `invite_expires_at`, `updated_at`, `invite_revision`
- **`audit_log` (7 cols):** `id*`, `workspace_id -> workspaces.id`, `actor_user_id -> users.id`, `action`, `target`, `detail`, `created_at`
- **`test_checkout` (7 cols):** `workspace* -> workspaces.id`, `owner* -> users.id`, `ref`, `session`, `plan`, `period`, `channels`

### Connections, Publishing & Approvals
- **`social_connections` (19 cols):** `id*`, `workspace_id -> workspaces.id`, `connected_by -> users.id`, `provider`, `platform`, `handle`, `external_account_id`, `status`, `access_token_enc`, `refresh_token_enc`, `token_expires_at`, `scopes`, `state_hash`, `connected_at`, `last_checked_at`, `last_refreshed_at`, `created_at`, `updated_at`, `state_expires_at`
- **`channel_publishing` (4 cols):** `connection_id* -> social_connections.id`, `paused`, `revision`, `resume_after`
- **`posts` (27 cols):** `id*`, `user_id -> users.id`, `workspace_id -> workspaces.id`, `author_id -> users.id`, `approved_by -> users.id`, `assignee_member_id -> workspace_members.id`, `platform`, `account`, `text`, `comment`, `media`, `date`, `time`, `timezone`, `status`, `post_type`, `recycle`, `recycle_until`, `sort_order`, `history`, `variants`, `youtube_title`, `result_reach`, `result_saves`, `result_clicks`, `created_at`, `updated_at`
- **`post_carousel_references` (4 cols):** `post_id* -> posts.id`, `manifest_version`, `revision`, `references_json`
- **`post_carousel_originals` (4 cols):** `post_id* -> post_carousel_references.post_id`, `item_id*`, `content_type`, `bytes`
- **`publish_queue` (9 cols):** `id*`, `user_id -> users.id`, `post_id -> posts.id`, `due_at`, `state`, `detail`, `created_at`, `processed_at`, `updated_at`
- **`retired_channel_slots` (7 cols):** `post_id* -> posts.id`, `platform*`, `account*`, `date*`, `time*`, `timezone*`, `cutoff`
- **`share_links` (10 cols):** `id*`, `post_id -> posts.id`, `user_id -> users.id`, `token_hash`, `expires_at`, `revoked`, `created_at`, `feedback_only`, `review_binding`, `review_scope`
- **`share_comments` (6 cols):** `id*`, `share_id -> share_links.id`, `name`, `body`, `decision`, `created_at`

### Accounts, Outreach, Analytics, Library & Messaging
- **`accounts` (8 cols):** `id*`, `user_id -> users.id`, `platform`, `handle`, `note`, `connected`, `created_at`, `updated_at`
- **`outreach` (14 cols):** `id*`, `user_id -> users.id`, `brand`, `from_account`, `date`, `status`, `status_date`, `status_dates`, `note`, `website_issue`, `reply`, `next_action`, `created_at`, `updated_at`
- **`outreach_opt_outs` (4 cols):** `user_id* -> users.id`, `brand_key*`, `brand`, `created_at`
- **`stats` (12 cols):** `id*`, `user_id -> users.id`, `date`, `platform`, `account`, `followers`, `reach`, `engagement`, `posts_count`, `source`, `created_at`, `updated_at`
- **`library_items` (8 cols):** `id*`, `user_id -> users.id`, `kind`, `name`, `content`, `sort`, `created_at`, `updated_at`
- **`bio_links` (7 cols):** `id*`, `user_id -> users.id`, `name`, `url`, `sort`, `created_at`, `updated_at`
- **`inbox_messages` (13 cols):** `id*`, `user_id -> users.id`, `platform`, `account`, `sender`, `message`, `reply`, `status`, `message_type`, `reply_confirmed`, `received_at`, `created_at`, `updated_at`
- **`whatsapp_team_notes` (10 cols):** `id*`, `workspace_id -> workspaces.id`, `origin`, `installation`, `conversation_id`, `author_id -> users.id`, `request_id`, `text`, `created_at`, `removed_at`
- **`whatsapp_thread_meta` (7 cols):** `workspace_id*`, `conversation_id*`, `assignee`, `assignee_member_id`, `human_takeover`, `updated_by`, `updated_at`

### Operational Guards & Cloud Portability
- **`idempotency_keys` (6 cols):** `user_id* -> users.id`, `resource*`, `key*`, `record_id`, `created_at`, `fingerprint`
- **`rate_limits` (2 cols):** `key`, `ts`
- **`SHADOW_NORM_SPEC` (Portability Layer):** Optional `ensureNormShadowColumns(db)` populates pure-JS Unicode-normalized shadow columns (`account_norm`, `handle_norm`, `brand_norm`, `search_norm`) for zero-rewrite migration to Cloudflare D1, Turso LibSQL, or Neon Postgres.
