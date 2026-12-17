## Context
The old list exposes actions on every row and stops at 200. A sender can contact two receiving accounts with the same text.

## Goals / Non-Goals
Read before logging. Preserve the existing manual record model and genuine undo. No invented provider threads.

## Decisions
Identify a selected record by numeric local ID, never by handle or message. A compact result opens one reader; the phone view replaces results instead of stacking panes. Keep a single capture form intact while navigating within the tab. Existing modal actions remain bound to a specific record.

## Risks / Trade-offs
A record may fall out of a filter after changes. Return to results rather than leaving stale actions. The app still cannot verify actual delivery from a local record.

A capture opened from an exact reader gets a new history entry. Keep only a non-sensitive reader-parent flag in addition to the existing subview marker. Back/Cancel restore the existing parent, and saving replaces the capture with the exact new record. A list capture still returns to results.
