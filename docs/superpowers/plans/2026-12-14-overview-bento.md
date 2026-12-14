# Overview Bento Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Use visual hierarchy to surface the user's next action on Overview.
**Approach:** Keep existing controls and scoped data; compose native responsive grids in the Overview. No storage or permission changes.
**Files:** Overview markup in index.html, layout in workspace.css, copy in renderDash in app.js, existing browser journey in scripts/qa_workspace_views.py.

- [ ] Extend the browser journey to check panel order, routes, focus and populated vs empty queue.
- [ ] Implement native-width Bento tracks and make due follow-ups reachable once.
- [ ] Verify the baseline difference and record local evidence separately from hosted behavior.
