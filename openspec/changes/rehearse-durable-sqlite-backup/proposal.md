## Why

A raw filesystem copy of the main SQLite file can omit committed frames still in the WAL. Live changes also need a verified copy before schema migration, not just a checklist.

## What changes

Add an operator-only CLI that requires an explicit source and new destination. Snapshot via SQLite in a private temporary directory, verify the copy and publish it without replacing an existing path. The output can be used on a separate rehearsal instance with its worker off.

## Scope

No database schema, APIs, scheduling defaults, hosted config, client records or frontend changes.
