#!/usr/bin/env bash
# Database backup for the WhatsApp Automation Tool.
# Usage: DATABASE_URL=postgres://... ./scripts/backup.sh [output-dir]
# Produces a timestamped, gzipped pg_dump that restore.sh can read back.
# The connection string is passed to pg_dump via the environment only; it is
# never printed. Requires pg_dump on PATH (PostgreSQL client tools).
set -euo pipefail

if [ -z "${DATABASE_URL:-}" ]; then
  echo "error: DATABASE_URL is not set" >&2
  exit 1
fi
if ! command -v pg_dump >/dev/null 2>&1; then
  echo "error: pg_dump not found on PATH (install the PostgreSQL client tools)" >&2
  exit 1
fi

OUT_DIR="${1:-./backups}"
mkdir -p "$OUT_DIR"
STAMP="$(date -u +%Y%m%d-%H%M%S)"
OUT_FILE="$OUT_DIR/wat-backup-$STAMP.sql.gz"

pg_dump --no-owner --no-privileges "$DATABASE_URL" | gzip -9 > "$OUT_FILE"
echo "backup written: $OUT_FILE ($(du -h "$OUT_FILE" | cut -f1))"
