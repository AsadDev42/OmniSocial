# Windows Meta Inbox CI Implementation Plan

> **For agentic workers:** Execute this bounded plan task by task with verification before release.

**Goal:** Fix the two Windows failures in CI run 50081449746 without weakening reply-journal assertions.

**Architecture:** Configure the existing five-second SQLite busy handler before opening WAL or migrating. Close failed startup handles. In restart fixtures, close every database before removing its directory, including on assertion failure. Keep the simultaneous-claim barrier and all delivery, privacy and authorization checks.

**Tech Stack:** Node built-in SQLite, node:test, Windows filesystem, OpenSpec.

## Tasks

- [x] Add `backend/test/db-startup-lock.test.js`: a worker holds an exclusive DELETE-journal lock on a disposable database, signals readiness, then releases it. `openDb(file)` must wait and finish WAL initialization and migrations. Run `node --test backend/test/db-startup-lock.test.js` before and after the fix.
- [x] Change `backend/src/db.js` to run `PRAGMA busy_timeout = 5000` before `PRAGMA journal_mode = WAL`, and close the handle if initialization throws.
- [x] Change `backend/test/meta-inbox-reply-store.test.js` to register one cleanup hook that closes the current restart handle before removing the fixture directory. Retain the explicit close/reopen and all replay checks.
- [x] Run `node --test backend/test/db-startup-lock.test.js backend/test/meta-inbox-reply-store.test.js backend/test/meta-inbox-read.test.js`, then the full backend suite and workflow CI gate. Record exact evidence in product QA and progress notes.

## Scope and acceptance

Actor: an operator starting the API while another process holds a brief SQLite lock. Startup waits within the existing five-second policy; a persistent failure still propagates. The regression uses synthetic local data and no provider network. API routes, roles, schema/migrations, stored reply digests, UI, Calendar, identity, pricing and diagrams do not change. Do not claim hosted or live-provider verification. The companion OmniSocial chat owns Node 22 delivery-receipt failures independently.
