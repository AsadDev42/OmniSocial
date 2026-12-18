# What competing workspaces make easier

Review of official flows and public screenshots for the ten requested competitors. Logged-in or paid accounts were not used. This is product-flow evidence, not a claim that OmniSocial matches all features or that any external provider was tested live.

| Product | Verified public flow | Pattern worth applying |
|---|---|---|
| Buffer | [Publishing setup](https://support.buffer.com/en-us/articles/getting-started-with-buffers-publishing-features-adhqleECyT), [All Channels](https://support.buffer.com/articles/how-to-use-the-all-channels-view-in-buffer-oqqE4Sdf3T), [Community](https://support.buffer.com/articles/using-community-in-buffer-jvTv4uQacA) | First connect a channel, then use a status-based queue across channels; account selection is explicit. Comment actions stay in their own surface with coverage limits. |
| Typefully | [Social Sets and Accounts](https://support.typefully.com/en/articles/8717684-social-sets-and-accounts), [Calendar](https://support.typefully.com/en/articles/9210135-scheduling-and-calendar), [MCP](https://support.typefully.com/en/articles/13128440-typefully-mcp-server) | Drafts, Calendar, and Analytics consistently follow the chosen set. Planning a slot and scheduling are distinct. AI can work on an actual draft, not just return copy. |
| Later | [Profile selection](https://help.later.com/en/articles/14682881), [Access Groups](https://help.later.com/en/articles/14686657), [Inbox](https://help.later.com/en/articles/14676545) | Visible profile scope in the Calendar; list-based review and a conversation sidebar. Unsupported networks need an explicit explanation. |
| Planable | [Calendar](https://help.planable.io/hc/en-us/articles/21715383136924-Calendar-view), [Approvals](https://help.planable.io/hc/en-us/articles/21715462785180-Approvals-and-Approval-Workflows), [Inbox](https://help.planable.io/hc/en-us/articles/29213177431836-Managing-your-Social-Inbox) | Change the view, not the workspace, to switch Calendar/Feed; approval belongs with the content and permission, not a generic “done” indicator. |
| Pallyy | [Social sets](https://help.pallyy.com/en/articles/11711879), [Approvals](https://pallyy.com/help/approvals), [Shared Calendar](https://pallyy.com/help/shared-calendar) | Client scope carries through the content workflow. Share and review are clear actions; make which content can be seen explicit. |
| Metricool | [Workspace map](https://help.metricool.com/get-to-know-metricool-p0zdh), [Analytics](https://help.metricool.com/how-to-use-and-explore-the-analytics-tab-lmd52), [MCP scheduling](https://help.metricool.com/schedule-and-edit-posts-through-an-llm-with-metricools-mcp-p8y4b) | Brand first, then reporting network and date range. A changed post should return a concrete confirmation and a link to the planner. |
| Publer | [Calendar](https://publer.com/help/en/article/what-is-the-publer-calendar-1rvu00u), [Post Insights](https://publer.com/help/en/article/how-to-rankfilter-your-post-insightsanalytics-5laxru/), [AI Assist](https://publer.com/help/en/article/how-to-generate-text-with-ai-assist-hsx8fq) | Produce editable text through explicit Insert, then schedule separately. Account/date/status filters stay near the records they affect. |
| Postiz | [Scheduling screenshots](https://postiz.com/blog/how-to-schedule-a-blog-post-in-postiz-step-by-step-screenshots), [MCP](https://postiz.com/mcp) | Select channels and review each platform's editable fields around one calendar. Do not infer first-party social Inbox coverage from scheduling. |
| Vista Social | [Profile groups](https://support.vistasocial.com/hc/en-us/articles/11328133941915-How-to-create-profile-groups-in-Vista-Social), [Inbox](https://support.vistasocial.com/hc/en-us/articles/4409614773531-Getting-started-with-the-Social-Inbox), [Reports](https://support.vistasocial.com/hc/en-us/articles/4413932445851-Getting-started-with-Reports), [Ask Vista](https://support.vistasocial.com/hc/en-us/articles/49115170173339-Getting-started-with-Ask-Vista) | Group-to-account scope; list → thread → assignment and notes. Reports make the selected profiles and missing sources visible. Chat has a clear entry point. |
| FeedHive | [Posting plan](https://docs.feedhive.com/planning-and-scheduling/setting-up-a-posting-plan), [Inbox](https://docs.feedhive.com/analytics-and-inbox/social-inbox), [Approval roles](https://docs.feedhive.com/workspace-management/approval-workflow-for-feedhive-teams), [Home chat](https://docs.feedhive.com/content-creation/home-chat) | Chat returns actual records and asks for confirmation before consequential changes. Recurring slots and approvals remain explicit. |

## OmniSocial flow decisions

| Journey | Current approach and gap | Acceptance for the next pass |
|---|---|---|
| First visit → account → first post | Account and connection directory already exist. In signed-in mode the readiness gate can block planning unless a provider is verified. A saved account is not a connection. | From the public start CTA, trace first own-account setup; show exactly who can connect, whether provider verification succeeded, and a planning path that doesn't silently imply auto-publishing. |
| Compose → draft → Queue → Calendar | Scope is in Compose settings, Queue filters, and Calendar. Existing scope can differ across screens. The new Assistant review shows Team/platform and returns the exact saved draft without sending anything. | Keep active scope visible across handoffs. Retain chosen filters and captions on navigation. Treat time reserved, review required, ready and delivered as different states. Preserve existing Calendar geometry. |
| Inbox and Comments | Separate entries by owner request. Account connection does not prove permission to read or reply. | Both surfaces start with connected-account capability; mobile list → detail → Back restores selection/filter; no live send simulated as verified. |
| WhatsApp | Separate conversation reader, real setup depends on the configured Business provider. | Make the route from account setup to first supported real message clear; confirm send only from provider evidence. |
| Analytics and competitor research | Recorded and connected data are distinct; competitors cannot provide private reach by default. | Put chosen scope, dates and source next to the result; show unavailable rather than zero. Test comparison periods and CSV from the same view. |
| Team, clients and support | Team roles and separate Support desk exist. Client approval belongs to a specific post revision. | Editor → reviewer → return to draft, role denial and exact focus; keep Help and support reachable as the navigation scrolls. |
| Mobile accessibility | Shell uses a shorter Search and More on mobile. More still has enough destinations that it must be checked at short viewport heights. | Actual pointer/keyboard targets and entry actions at narrow widths; no horizontal scroll hiding a canonical action. |

## AI action rollout

1. **Team draft pilot:** one reviewed, unscheduled caption from a chat reply, exact scope and stable retry key; no publish and no automatic action from model text.
2. **Read-only context:** own Queue/calendar and Analytics summaries with exact scope and source; private conversation history never leaked to another workspace/member.
3. **Review and scheduling:** verify exact post revision, platform/account, date, time and timezone before a proposed change. Keep approval gates.
4. **Messages and delivery:** review recipient/thread and message with current provider permissions. Require user confirmation and actual provider receipt before claiming delivery. Destructive/account/team changes are not generic assistant actions.

No change here to the logo, theme, billing, signed-in competitor systems, or any real social account.

### Removed or clarified in this pass

Accounts and Team already had canonical desktop/mobile navigation. Removed their repeated Profile entries; Profile keeps Settings, sign-in and personal utilities. Compose now names Team in the schedule disclosure and shows the current workspace in its collapsed summary, so an assignee is discoverable even for an unscheduled draft. Keep separate Inbox and Comments; they are not duplicates.

### Verification scope
- Chromium checked entry/setup Back and Forward, Composer first screen and exact draft handoff, separate Comments/Inbox/WhatsApp destinations, Analytics ranges/CSV, Team assignment/role flow, and phone Campaigns discovery. Team assignment was exercised against a disposable real API; campaign and connected provider fixtures did not write to social accounts.
- Saving through Assistant includes cancel, exact Team+platform+caption, lost receipt and same-key retry; server contract checks outsider/viewer rejection and zero publishing-queue records. This does not prove actual hosted chat, social delivery, or authenticated competitor journeys.
