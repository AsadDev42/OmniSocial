# Public WhatsApp Help: fictional practice vs. real messages
Before: Help linked to WhatsApp but did not explain the setup choice, the local practice control or the workspace connection required for a real Inbox.

After: Use local planner → Try local practice now has explicit instructions. Live read/reply needs sign-in, the matching companion and a verified WhatsApp Business number. A reachability check does not connect an inbox and a test reply does not prove delivery.

Product QA: `CHROMIUM_PATH=/tmp/chromium python scripts/qa_whatsapp_public_help.py` covers 320px touch and 1440px keyboard from public FAQ and Help into fictional practice, returning to the disconnected Inbox and finding the canonical backend address. No horizontal overflow, account sign-in, API/provider traffic or real message.
