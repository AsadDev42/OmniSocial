# Explain Composer Backup Media Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to follow the tasks in order.

**Goal:** Tell an operator before they restore a Personal backup that a device attachment on an unqueued Composer draft is not in the file.

**Architecture:** In `app.js`, derive plain copy from the sanitized optional draft and reuse it in the existing download/confirm/receipt messages. Preserve the transfer shape, exact caption and scheduling fields, and Compose's separate attachment recovery. No UI primitives or tokens are needed.

**Spec:** [Explain Composer backup media](../../../openspec/changes/explain-composer-backup-media/proposal.md).

- [x] Reproduce a true backup/restore round trip through Settings at 390 and 1440px using generated photos and fresh browser storage.
- [x] Add a narrow Composer draft warning to the existing permission/restore interactions; no change to how media is serialized or read.
- [x] Run the new Chromium test for source original bytes, canceled replacement, destination preview records, unavailable originals and the normal explicit Compose recovery.
- [x] Validate OpenSpec and document actual verification boundaries.
