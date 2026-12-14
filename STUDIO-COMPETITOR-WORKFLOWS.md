# OmniSocial workspace redesign

Keep the public website separate. This pass restructures the work inside the app without changing saved-post, account, outreach, or server permissions behavior.

## Research and how it changed the workspace

| Verified reference | What it changed here |
| --- | --- |
| [Buffer Calendar](https://support.buffer.com/en-us/articles/how-to-use-buffers-calendar-feature-FSSKbH32DN) and [Buffer drafts](https://support.buffer.com/en-us/articles/saving-and-scheduling-draft-posts-CBLXg1yFXp) | Queue and Calendar are adjacent views of the same records. A dated draft remains a draft. |
| [Planable My Approvals](https://help.planable.io/hc/en-us/articles/28555055158044-Reviewing-content-in-My-approvals-section) | Overview and Planner have a focused In review entry. This is the existing status filter, not a claim that Personal mode has shared approvals. |
| [Metricool Calendar](https://help.metricool.com/how-to-schedule-content-from-the-calendar-q8ymv) | Calendar stays a creation and editing surface. Users can still return to the exact record and its account. |
| [Hootsuite Composer](https://help.hootsuite.com/s/article/create-publish) | Keep writing and selecting the destination together, with a distinct account-specific preview and scheduling area. |
| [Agorapulse List view](https://support.agorapulse.com/en/articles/18786529-the-publishing-calendar-s-list-view-explained) | Keep the filtered queue and editing actions reachable without forcing calendar use. |
| [respond.io WhatsApp templates](https://respond.io/help/whatsapp/whatsapp-message-templates) | Keep messaging distinct from feed publishing and clearly link to the companion setup. |

## Acceptance boundaries

- Home presents the next queue items and real actions before setup reminders and secondary statistics.
- Queue, Calendar, and review filters remain distinct views of existing post data. Legacy URLs and original control IDs remain usable.
- Compose starts with writing, attachments and destinations. Preview and scheduling share a separate inspector. Review and save still use existing validation and permissions.
- Outreach follow-ups, the manual inbox, and WhatsApp have separate entries. These shortcuts do not send messages. Metrics and Team access have direct in-page entry points.
- Local accounts and manual states do not imply a provider connection, publication, shared access, or real WhatsApp delivery. The hosted gate in the 48-review ledger is unchanged.

Run `CHROMIUM_PATH=/path/to/chromium python3 scripts/qa_workspace_views.py` for the responsive, browser-local redesign journey.
