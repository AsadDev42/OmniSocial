# Social accounts: visual hierarchy recheck
Baseline: b8a84fb, three fictional saved accounts in the existing browser-local workspace. Verified in Chromium. No provider operation or hosted access was used.

At 390px, the first account row started at y781 before the change and y648 after. The mobile filter group got 52px shorter; at 320px filters stack to keep long native labels readable. The old account list had a box around the whole directory and separately bordered controls on each account and every platform shortcut. The revision keeps borders where a form input needs one, leaves the connection summary as a text strip, splits records using horizontal hairlines, and gives Add account the only filled action. The available platforms open the same exact account editor.

The dedicated fixture checks light and dark at 320, 390 and 1440: no horizontal overflow; Add account first in visual and tab order; touch targets; GBP search and category filter; exact-platform preselection and focus return; exact account-details navigation. The account and Calendar routes, logo, design tokens, status meaning and stored data are unchanged.

The same review pattern is worth applying to Connections, Outreach and Analytics separately: avoid a framed outer panel around already bordered form controls, distinguish real editable inputs from secondary link-like actions, and keep status as text rather than decorating every instance. This note does not claim those screens passed.
