# First website visit: find a network for local planning

Base app: `1c0387e` (PR #104), with the Home proof-to-task change. Features
and Platforms retain existing app tokens, proof assets, logo, language
and section routes. This is a filter and product wording change only.

## What broke

Platforms said to post manually unless you configure delivery. Its
“Manual by default” filter nevertheless displayed only Facebook Group,
X and Reddit, hiding the other 15 feed-planning choices. At 320px, following
Home's Compose proof → Features → Platforms, applying that filter and
searching Instagram returned “No matches.” Instagram works as a local
drafting destination even without a provider.

## What changed

“Local post planning” shows all 18 platforms with feed previews. “Manual
handoff recommended” applies to the existing narrower set only. Provider
and connector options still have their own conditional categories.
WhatsApp remains a separate messaging workflow, not a feed preview.
Filtering does not connect an account or establish which provider will
work. No provider settings, runtime, style, or data model changed.

## Evidence

Local Chromium: 320px dark touch, 390px light touch and 1440px dark keyboard
activation. Visited Home proof → focused Features task, verified the real
manual-inbox/Meta boundary and browser Back, then followed Platforms.
Filtered 19 to the 18 local destinations and Instagram to exactly one.
Used its preview, entered a sample caption, continued in the same tab,
selected the local planner, added a test account (explicitly not
connected), saved and re-opened Queue after reload. Checked the three
manual recommendations, filter reset, and WhatsApp’s separate and
truthfully marked destination. All same-origin Features/Platforms path
targets existed. No provider or API contact.
