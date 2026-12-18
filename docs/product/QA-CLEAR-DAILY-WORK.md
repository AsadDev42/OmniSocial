# QA: website to daily work

Evidence uses the current checkout, Chromium with isolated browser storage, and disposable loopback fixtures. It does not use real accounts, send real messages, or confirm live provider delivery.

| Journey | Result |
|---|---|
| Hero and preview | Real calendar post visible in first viewport at 320, 390 and 1440px. One editable platform picker; native practice disclosure and older example links work. |
| Scroll and first entry | Five contexts covered chapter anchors, backscroll, reduced motion and no-JavaScript fallback. Website Sign in opens the existing server form; this is not proof of hosted login. |
| Website → Composer → Queue | At 320, 390, 768 and 1440px the same caption survives reload, a local account can be added, and a Ready record stays a manual publishing handoff after queue reload. |
| Engagement | Inbox, Comments and WhatsApp remain separate destinations (320, 390, 1440px). Eight viewport/theme cases retain the manual message filter, reader and capture. Live provider behavior was not exercised. |
| Connected-source guidance | Simulated missing source, permission repair, successful empty response, and loaded-thread search with no added requests. Browser → actual loopback API → isolated Meta readers passed at 320, 390 and 1440px. |
| Accounts and metrics | Exact account details, separate operation notes, source-specific Analytics actions, manual metrics persistence and export checked against synthetic data. |

| Compose disclosures | Eight width/theme contexts confirm one preview, usable order, and comment/date persistence after reload. |

## How to repeat

- `python scripts/qa_clear_daily_work.py`
- `python scripts/qa_homepage_first_proof.py`
- `python scripts/qa_website_workflow_story.py`
- `python scripts/qa_website_onboarding.py`
- `python scripts/qa_comments_navigation.py`
- `python scripts/qa_inbox_source_hierarchy.py`
- `python scripts/qa_meta_inbox_reader.py`
- `python scripts/qa_meta_inbox_loopback.py`
- `node scripts/workflow-gate.mjs --fast`

The Calendar interior, approved logo, design system, API, data model and existing sync semantics are unchanged. GitHub Pages hosts the browser app and website only.
