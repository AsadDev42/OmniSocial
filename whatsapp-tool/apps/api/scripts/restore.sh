#!/usr/bin/env bash
# Database restore for the WhatsApp Automation Tool.
# Usage: DATABASE_URL=postgres://... ./scripts/restore.sh <backup.sql.gz>
# DESTRUCTIVE: applies the dump to the target database, replacing whatever
# the dump drops/creates. Asks for confirmation unless --yes is given.
# Requires psql on PATH (PostgreSQL client tools).
set -euo pipefail

BACKUP_FILE="${1:-}"
CONFIRM="${2:-}"
if [ -z "$BACKUP_FILE" ] || [ ! -f "$BACKUP_FILE" ]; then
  echo "usage: DATABASE_URL=... ./scripts/restore.sh <backup.sql.gz> [--yes]" >&2
  exit 1
fi
if [ -z "${DATABASE_URL:-}" ]; then
  echo "error: DATABASE_URL is not set" >&2
  exit 1
fi
if ! command -v psql >/dev/null 2>&1; then
  echo "error: psql not found on PATH (install the PostgreSQL client tools)" >&2
  exit 1
fi

if [ "$CONFIRM" != "--yes" ]; then
  echo "This will restore $BACKUP_FILE into the database named by DATABASE_URL."
  printf "Type RESTORE to continue: "
  read -r ANSWER
  if [ "$ANSWER" != "RESTORE" ]; then
    echo "aborted"
    exit 1
  fi
fi

gunzip -c "$BACKUP_FILE" | psql --set ON_ERROR_STOP=on "$DATABASE_URL" >/dev/null
echo "restore complete from $BACKUP_FILE"
