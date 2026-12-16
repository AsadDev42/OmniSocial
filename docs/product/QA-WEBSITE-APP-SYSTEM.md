# Public website: app-native design acceptance

The old website used its own parchment/plum ramps, Georgia headings and a violet stripe, despite the app using system sans, quiet graphite surfaces and a violet accent. The independent baseline checked Chromium at 390px light and 1440px dark. The mismatch was a separate visual system, not the logo or the product.

## Direction

OmniSocial is a browser-first workbench for planning and following up on social posts. Its public site should feel exact, quiet and useful: an extension of opening the app, not a glossy template. The genuine Calendar and Compose tasks are the main visuals. One primary draft action, explicit browser/provider boundaries, understated neutral chrome, and role-defined focus/selection replace purple decoration.

Applied [Unslop UI guidance by Damir Sokolovsky](https://github.com/heydamir/unslop/blob/main/skills/unslop/SKILL.md), CC BY 4.0, as a read-only design reference. Reused OmniSocial's actual spacing and semantic design tokens; added no frontend dependency and did not run the upstream snapshot or install scripts. [Adobe Spectrum](https://spectrum.adobe.com/page/design-tokens/) is a reference for token roles, not a replacement palette. Review owns separate visual, flow and regression evidence, following [The Agency's Reality Checker](https://github.com/msitarzewski/agency-agents/blob/main/testing/testing-reality-checker.md) as a reference, not an installer.

## Evidence

- Computed values match the app on public Home and Features: system sans; light page #f7f7f5; dark #141415. Shared checks at 320/390/1440 in each theme cover ten pages, no horizontal overflow and the same logo/asset freeze. Measured minimum checked text contrast 5.76:1; tested control boundary at least 3.27:1.
- Home: real image, three product proof choices, Enlarge, exact local draft transfer, reduced motion. The app Calendar layout, approved brand files and screenshot originals remain unchanged.
- Features: five destinations; direct hash and Back/Forward; one clear work panel when JavaScript is available; all goals readable without it. Keyboard and touch tests verify links into real app work, not a fake demo.
- Verification sources: `scripts/qa_press_website.py`, `scripts/qa_homepage_first_proof.py`, `scripts/qa_feature_handoffs.py` and `scripts/qa_approved_identity.py`. This is not full website/app acceptance, backend deployment, OAuth proof, or verified provider delivery.
