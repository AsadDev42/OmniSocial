# Campaigns toolbox: every tab, one work panel
Before: 320px and 390px fit three whole tabs. The keyboard's End and Arrow keys also stopped at three even on desktop. Tapping RSS followed by Home left RSS and Ad drafts selected with both work panels stacked.

After: the keyboard follows all eight mounted tabs in their actual visual order and scrolls only the tab strip. Home, End, wrap and both Arrow directions use the same activation as a click, so only one tool panel is visible. An unsaved local Ad form remains intact after visiting RSS and other tools. Routes, provider behavior, Calendar, approved identity and design tokens are unchanged.

Product QA at 320px, 390px and 1440px: all eight tabs, exact controlled panel, one selected tab, one keyboard stop, unchanged vertical scroll and hash, native and extended tools, pointer RSS/Shortlinks, nested Studio independence and retained exact Ad draft fields. A separate native-only startup at 320px covered the first three tabs before extensions are mounted. Tests use no signing in, provider requests, writes or spends.

Technical QA: `CHROMIUM_PATH=/tmp/chromium python scripts/qa_campaign_tool_keyboard.py`. Adjacent Campaigns draft-first passed eight viewport/theme cases and MCP Setup passed two viewport cases. Strict workflow checks and all 830 backend tests passed in the candidate checkout. Native assistive technology/browser coverage is not claimed.
