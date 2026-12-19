---
name: omnisocial-ux-design
description: OmniSocial UX design skill. Every design change is written up with what, why, how, reason, rule and design sense. Simple examples as the test, rules drawn from 28 UI sources, and the nav-crash lesson from the demo. Read this before any OmniSocial UI work.
---

# OmniSocial UX Design Skill

## What this is based on
- The skill is built from 28 UI sources (NN/g, Baymard, Material 3, Apple HIG, shadcn, Smashing, Carbon). Full list: `~/workspace/your_files/OMNISOCIAL-UI-DESIGNER-KNOWLEDGE-2026-12-19.md`
- Asad's reels Dg0fKYGNkko and DglD81uq89N are from @uidesignmahsa. Summaries and captions of 40 reels from that channel were extracted (see the "Channel extract" section below). The video frames were not viewed. The summaries are the evidence, never a guess.
- Asad's rule: **a simple example**. If a design cannot be understood from one example, it is not clear yet.

## Required format for every design change
Write each change in this order, otherwise the change is unfinished:
1. **What**: what changed, one line
2. **Why**: what problem the user had
3. **How**: how it was done in code or UI
4. **Reason**: proof, such as a source number, a demo test or a count. No proof, no reason
5. **Rule**: what permanent rule this produces
6. **Design sense**: the designer's eye: hierarchy, spacing, one primary action, where the eye goes first

## Required rules (from the 28 sources)
1. Dashboard: 3 to 5 KPI cards, each with value, change and sparkline. The chart answers a question, detail goes in a drill-down.
2. Every card has a fixed anatomy: a summary in the card, the full data in the detail. One card, one job.
3. Forms are a single column, labels always visible above the field, a placeholder is not a label.
4. Fewest possible fields. Do not show what is not relevant to this platform or task.
5. Errors sit inline next to the field, with color and icon, and typed input is never wiped. An error never lives only in a toast.
6. Empty state = the reason plus one call to action. Loading = skeleton. Never a blank screen.
7. Inbox is a work queue: three panes on desktop, one pane plus back on mobile. Assign and snooze in place, without changing the page.
8. Composer = accounts, editor, preview. A character ring per platform, and a Checks panel before publishing.
9. The table gets the full space, with a toolbar and batch actions. A chart for trends, a table for comparison.
10. Navigation changes with screen size. At most 2 or 3 actions in the header, the rest in overflow. Search is live and shows its scope.

## Design sense check (on every screen)
- Where does the eye go first? That should be the most important thing.
- One screen, one primary button. Two big buttons means there is no primary.
- Touch targets are at least 44px. A focus ring is visible on every button and input.
- Empty space is not a fault, it is room to breathe. Filling every card is not design.
- Color carries meaning: red only for danger, green only for success. No color for decoration.
- One language: the label the user reads is in the language of their task. Not half Roman Urdu and half English.
- Animation stops under reduced motion. Motion serves meaning, not show.

## Lesson from the demo (2026-12-19)
- What: 1 of 17 nav items worked. Why: the elements `recordMetricsLink` and `overview-metrics` were missing from the HTML, the script stopped right there, and about 2,600 lines never initialized.
- Rule: **an element that can ever go missing must have a guard** (`?.addEventListener`). One missing element must not stop the whole app.
- Rule: a design is done when it passes a click test on the running demo. Never call it done from reading code.
- Demo data is always labeled, only on `?demo=1`, and never overwrites real data.

## How to work
1. Look at the screen first through the user's eyes: what is the first job, and how many clicks does it take?
2. Check it against the 10 rules above and write down which one breaks.
3. Fix one small chunk, run the demo, click-test it and report a count (for example nav 17/17).
4. Say plainly what was not tested (screenshot, mobile, screen reader, a real account). Never call a partial result complete.

## Reel extract: 17 Design Polish Tips (2026-12-19, actual extract)
- Source: Instagram reel Dg2mDu4Rx75 by @charles.unemployed (Charles Liu), "17 Design Polish Tips to Give Claude (Before you publish)". Caption: comment "POLISH" for the polish skill and prompt.
- Method: the title was confirmed from the thumbnail, the caption came from a trend search, and the 17 points came from a Facebook/Instagram crosspost summary (search result). The video frames could not be reviewed screenshot by screenshot (the Instagram account is not connected, media is null). The list comes from the crosspost summary, so there is no frame-by-frame claim.
- The 17 tips: 1) fewer alignment lines, 2) meta tags and a preview image, 3) animation at 24fps or more, 4) all shades from one hue family, 5) buttons on one line, 6) eased gradient, not a hard fade, 7) slashed zero in the code font, 8) overlapping elements fade as a group, 9) the active row highlight is clearly separate, 10) your own design system tokens, 11) never remove the keyboard focus ring, 12) no sideways scroll on mobile, 13) thin strokes and small text that disappear at small sizes: avoid them, 14) urgency by word ("Past due"), not by red color alone, 15) full screen with 100svh, 16) shadows tinted toward the background color, not gray, 17) an opening quote mark hangs outside the text block.

## Avoiding AI slop: required check (reel plus anti-slop sources)
- Slop test: if it looks "made by AI" at first glance, find the tells and remove them.
- Purple-blue gradient, gradient text, everything a rounded box, three equal cards, a centered hero: these are default tells, not to be used without a reason.
- One accent, used sparingly. No pure #000 or #fff, use hue-tinted near-black and off-white.
- A real type scale (12/14/16/20/24/32), heading line-height about 1.1 to 1.2, body 1.5 to 1.6, reading text up to 65ch, text-wrap balance or pretty.
- Numbers use tabular-nums. Spacing comes from the 4px scale tokens, no magic numbers.
- Design every state: empty (reason plus one call to action), loading skeleton, error next to the field, success. An unhappy state left as default is an unfinished design.
- Show the real product and data, not abstract decoration. Copy is specific, not generic platitudes.
- Animation serves meaning, never below 24fps, off under reduced motion. Do not remove animation or interaction when Asad has asked for it.
- Before publishing, check every screen against the 17-tip list and report how many passed.

## 2026-12-19 applied (OmniSocial)
- Done: 100vh to 100svh (2 places), overflow-x:clip, text-wrap balance and pretty, slashed zero, hanging quote, active nav and command accent bar, analytics eased gradient, buttons nowrap on one line, tinted shadow. Already in place: meta and OG preview, focus ring, design tokens, tabular numbers (16 places).
- Still to check: counting alignment lines, overlapping group fade, urgency words everywhere, and 24fps on a real device. No pass is claimed without a live screenshot or device test.

## Channel extract: all @uidesignmahsa reels (2026-12-19)
- Source: Asad's first two reels, Dg0fKYGNkko (Google Calendar redesign) and DglD81uq89N (WhatsApp redesign), both by @uidesignmahsa (25,889 followers, confirmed from the caption extract).
- Honest method: the Instagram account is not connected (`accounts` is empty), so the `hatch-zeitgeist` caption search and a `social.search` author search found summaries and captions of **40 reels** from the channel (posts from 2026-11-08 to 2026-12-18). Video frames were not viewed screenshot by screenshot. The what, why and how for each reel comes from the summary evidence, with no claim about frames. If the channel has more reels they are not in this extract. If the account gets connected, the rest will be added.
- Reel list (40): hierarchy lesson DfpkmAhHFFJ, Pinterest Dg3D4RlM13O, IKEA Dg-rWaXBe6G, Outlook DhGWYKnhfRK, Zara Dg5os2fvat1, basic-design lesson DfaGU0fFe86, Gmail DgNkOpiA2_S, Calendar Dg0fKYGNkko, Etsy Dg8NgU8B5ir, YouTube DgnoyiRhau5, Amazon product DgTCYnjtH5T, Revolut Kids DgsyVZoBOhE, Calculator DgvXFvlhRMe, Facebook DgdVkhwKISs, presentation lesson Dfcq7KWCGQN, Starbucks Df7ioiymTD6, Netflix DgF12P_I37e, Food Tonight DgqNi46uNe9, Spotify DgDRCBuj1mz, Monzo DgYKZ6ouMRu, Airbnb DgAsOqNglVj, pretty-vs-usable Dfka-d9k_U1, Google Maps Df2ZFefFYsD, Audible/Stitch DgVwolauV5z, LinkedIn notifications Df493DUj37t, workflow Dfm_v-XCqIZ, Amazon home DfxPer4DPgD, Strava DgK_ZqPvRjU, Trainline DfuqqaYHKZA, WhatsApp DglD81uq89N, study-apps DfuuH8zioBV, Airbnb search Dfh00G1Eqfp, quit-design DfXhirkDKCI, learning DfU80pUHKS9, DoorDash Dgx6VDJM-e8, Figma Auto Layout DfsJVyskTNb, Booking.com DfsF38iEhsc, changing-requirements DgF5R-8AdME, Uber Eats Df-Hcc1iV2b, senior I-don't-know DffPyJbDGoZ.

### How she works (method from the 40 reels)
1. **Problem first, pixels later:** every redesign starts with one sentence about what is confusing, scattered or hidden (Calendar: cut-off blue labels; IKEA: price buried under the photo; Outlook: action emails lost in the crowd). Figma opens afterwards. Her own rule: "What problem am I trying to solve?"
2. **Hierarchy = the answer to the first glance:** remove the unnecessary, make the main action the biggest, and let the user know the next step without thinking. The goal is not "cleaner", it is "know what to do next without thinking".
3. **Key info without scroll or tap:** name, price and stock (Zara, IKEA, Amazon), rating, hours and Free (Maps), unread count (WhatsApp), stars and next reward (Starbucks). The deciding information is on the first screen, detail is expandable or behind a swipe.
4. **Group the scattered:** related things in one card, box or section: "Needs you" (Outlook), trust card (Airbnb), three delivery cards (Amazon), stacked promotions card (Gmail), time groups (Gmail, LinkedIn), topic clusters (Pinterest).
5. **Chips and pills beat dropdowns:** month chips (Calendar), filter chips (WhatsApp, DoorDash, IKEA accessories), amenity chips (Airbnb), nav chips (Amazon, Booking). One tap, every option visible.
6. **Primary action in the thumb zone, pinned or floating:** Add to bag (IKEA), Directions (Maps), Check availability (Airbnb), compose (Outlook), search button (Uber Eats), floating pill nav (WhatsApp, Gmail, Spotify, Monzo). Secondary navigation small, primary large.
7. **A photo or map as the hero when it is the product:** Zara, Etsy and DoorDash food photos, the Strava map, the Netflix trailer, Airbnb photos. Right after the photo come the name and the deciding info on a clear sheet or card.
8. **Calm through consistency:** same-height cards, one grid rhythm, 8-point spacing (8/16/24/32), only 3 or 4 font sizes, dark gray instead of pure black, consistent white space. Random spacing makes a design basic and noisy.
9. **Glanceable badges, icons and color:** event color badges (Calendar), stock status, rating and time without a tap (Uber Eats), count badges (LinkedIn filters), content-type icon (Gmail). The purpose is clear without opening anything.
10. **One thing at a time:** Airbnb search shows only Where, When and Who, with the other filters on demand. The header has one job (Outlook), every section has one job.
11. **Personal or contextual cue on top:** greeting and resume (Spotify, Booking), "Coming up" next meetings (Calendar), progress gauge (Starbucks), time-based header (Tonight, Gmail groups).
12. **Plain-language labels:** "Channels you may like" (YouTube), "Needs you", "7 new this morning". The user's language, not the system's.
13. **Before/after proof:** every redesign ends with a side-by-side comparison. Show the change, do not just tell.
14. **Build a system, do not patch by hand:** Auto Layout and components so the layout does not break with text or resizing (Figma reel). Study real apps for the "why", not to copy the look (20 minutes a day).
15. **Do not assume, test:** the senior rule "I don't know, let's test it with users". Do not say yes to every client change: protect the main flow, fix the biggest problem, then launch and test.

### Trade-offs raised in her own comments (required check)
- In the pursuit of calm and clean, density, business needs and accessibility can suffer: demoting promotions is an ad business matter (Gmail), small icons and tap targets are an accessibility problem, and an iOS-glass look can eat brand identity (comments on Calendar, YouTube and Spotify). The rule for OmniSocial: clean up, but do not make information disappear, keep tap targets at 44px or more, and keep our own identity (color and language).

### Apply map for OmniSocial (check every screen)
- Dashboard = Starbucks and Monzo pattern: hero number plus progress plus "Do today" (Needs you), KPI cards of the same height, primary action first and within thumb reach.
- Queue = WhatsApp and Gmail pattern: lift unread or failed items into their own card, filter chips in one row, time groups, count badge.
- Composer = Calendar form pattern: big title first, account chips, toggles in one row, Schedule pinned as the primary action.
- Inbox = Outlook pattern: the "Needs you" group first, agent and action cards with reply buttons in place, search within thumb reach.
- Analytics = Zara and Starbucks pattern: insight hero first, four KPI cards of the same height, sticky range chips, detail table below.
- Connect and Library = IKEA pattern: key info in the card, a compatibility or status badge, expandable detail, a floating or pinned primary action.
- On every screen: write the problem in one sentence first, then check against the 15 rules, take before/after demo screenshots and report a count.
