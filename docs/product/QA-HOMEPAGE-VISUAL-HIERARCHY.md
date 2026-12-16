# Homepage visual hierarchy: competitor and visitor review

This is a marketing-homepage audit, not feature parity, a user study, or a new brand. The final logo, current app theme, and Calendar application layout are protected.

| Official reference | What works | Apply to OmniSocial |
|---|---|---|
| [Buffer home](https://buffer.com/) and [Publish](https://buffer.com/publish) | A clear signup action, then a week of plausible posts to explain the product. | Let visitors see an actual dated draft, then try their own. Do not copy its signup form, logos, or adoption claims. |
| [Later scheduler](https://later.com/social-media-scheduler/) | The scheduler page explains one calendar job. The main site is now influencer-oriented and is not a direct scheduler comparison. | Lead with a concrete scheduling job; keep the difference between local planning and provider publishing clear. |
| [Hootsuite](https://www.hootsuite.com/) | Trial/demo actions and customer proof sit near the buying decision. | Put verifiable product evidence beside the action, not synthetic testimonials. |
| [Metricool](https://metricool.com/) | A direct free-account action, then product and partner proof, then workflows. | Keep a clear free local route and honest setup notes; claim no partnerships or performance. |

## Before: observed on the public site

- Chromium, 390 × 900: the Calendar card started at y409 and ended at y1132; the viewport showed filters and chrome, not the example post caption. The directory started around y1161 and the actual trial editor around y1546.
- Chromium, 1440 × 900: the full 1280px capture was drawn approximately 592px wide. The large title and dense, small screenshot competed for attention, while the actual editor began around y1156.
- The warm paper surfaces, restrained violet, approved wordmark, and typography are not the root problem. Real evidence was framed around controls rather than the result a visitor came to see.

## Acceptance

- The first phone screen shows a legible example post and the obvious next action. Visitors can still enlarge the full genuine product capture.
- The sample editor still updates its preview, hands the draft to the local planner, and does not publish or claim connection.
- Check 320, 390, 1440px, light/dark, keyboard, and reduced motion. Record actual dimensions and regressions separately; do not infer conversion impact.

## After: candidate Chromium observations

- At 390px the editor starts at y751 instead of y1546, about 795px earlier. The caption is visible at y575; the original full shot is still available through Enlarge.
- At 1440px the editor starts at y605 instead of y1156. The excerpt starts at the Calendar work area, not the sidebar or search field. Full desktop screenshot is unchanged.
- The hero has a single visual action, Try a draft. Header Open app remains for returning users. The sample editor retains platform switching, caption preview, and no-sign-in draft handoff.
- Viewport evidence at 320/390/1440 with reduced motion and action trace is reproducible in `scripts/qa_homepage_first_proof.py`. No social send, conversion rate, provider verification or competitor adoption data was exercised.
