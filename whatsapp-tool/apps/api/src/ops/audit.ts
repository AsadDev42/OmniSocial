// Audit helper (Phase 5). Wraps the audit_log repository with a
// fire-and-forget recorder: auditing must never break the action it records,
// so failures are logged and swallowed. Details are short human strings and
// must never contain secrets (tokens, passwords) — callers pass summaries.

import { randomUUID } from "node:crypto";
import type { AuditLogEntry } from "@wat/shared";
import type { Repositories } from "../db/repositories";
import { createLogger } from "../lib/logger";

const log = createLogger("audit");

export function recordAudit(
  repos: Repositories,
  entry: Omit<AuditLogEntry, "id" | "at">,
): void {
  void repos.auditLog
    .add({
      ...entry,
      id: randomUUID(),
      at: new Date().toISOString(),
    })
    .catch((err: unknown) => {
      log.warn("audit write failed", { action: entry.action, error: err });
    });
}
