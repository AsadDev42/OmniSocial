# Local ad campaign save and recovery

Product flow: Campaigns → New ad campaign draft → preview → save → reopen → mark for review → confirm a local spend cap → record results → pause or delete. The planner never connects ad accounts, launches an ad, or moves money.

On the draft combined locally with the current marketing main:

- **390px and 1440px Chromium:** a refused write keeps all draft fields, shows a storage error and leaves storage unchanged. A refused approval keeps the previous stage. Cancel does not record approval. Confirmed approvals and manual results survive reload, including the calculated cost per recorded lead.
- A stale tab cannot overwrite a newer list; campaigns at capacity remain intact and the unsaved draft stays in the form. Pause and deletion are verified after reload. The synthetic browser run allowed no external requests.
- Adjacent browser checks passed for Team Carousel (private images and recovery), Personal backup isolation, AI DM local/model boundary, Sites version recovery, WhatsApp loopback Inbox and marketing navigation/screenshots.
- Backend: 500 passed with loopback proxy disabled. WhatsApp companion: 205 passed and workspace type checks passed after building its shared package.

Not tested here: hosted approvals or external ad services, provider delivery, full product acceptance, or competitive feature parity. No deploy.
