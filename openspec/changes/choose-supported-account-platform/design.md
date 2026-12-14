## Context

The existing platform definitions and account workflow already own canonical names and storage. Free text exposes unnecessary typos and makes platform discovery difficult.

## Goals / Non-Goals

List all supported entries, prevent a blank selection, preserve keyboard and cancel behavior, and preserve Compose's current platform when coming from an in-progress draft. Provider connection and retiring seeded example accounts are separate changes.

## Decisions

Render platform labels with the canonical definitions, reuse the native shared dropdown, and leave existing handle/link validation and explicit local-only confirmation unchanged.

## Risks / Trade-offs

The generic prompt is used by sensitive confirm and password flows too. Verify that another prompt restores its original input and enabled state after cancel or changing options.
