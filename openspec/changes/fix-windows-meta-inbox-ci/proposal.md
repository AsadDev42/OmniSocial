# Fix Windows Meta Inbox CI

## Why
Windows CI run 50081449746 failed because restart fixture cleanup ran before its reopened database was closed, and concurrent database startup encountered WAL recovery before its busy timeout was configured.

## What Changes
- Configure the existing SQLite busy timeout before WAL initialization and close unsuccessful startup handles.
- Close restart-fixture handles before directory removal.
- Exercise startup under a temporary exclusive lock while retaining concurrent journal-claim coverage.

## Impact
Affected capability: database startup. No API, role, schema, provider delivery, UI, brand, Calendar or pricing changes.
