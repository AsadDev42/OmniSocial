## Context

Wikimedia publishes worldwide English Wikipedia page views by UTC day. Recent completed days can arrive late; the default is two days ago. The dataset is not search interest, unique readers or readership by country.

## Goals / Non-Goals

**Goals:** One source-attributed snapshot selected deliberately by day, with an equivalent local CSV.
**Non-Goals:** Background refresh, network posting, geographies, cross-source comparisons, novelty, or syncing research into workspace records.

## Decisions

Use a fixed official Wikimedia HTTPS path and the browser identification header, without cookies, authorization, referrer or redirects. Bind response and CSV to the selected project/day, preserve provider rank ties, and show retrieval time separately. Reject oversized or invalid responses. Invalidate results on date change and ignore canceled responses. Show source limits instead of filling gaps.

## Risks / Trade-offs

A recent day or offline session can have no results. Explain the cause where known and allow an explicit retry or earlier UTC day; never substitute a different date or stale data.
