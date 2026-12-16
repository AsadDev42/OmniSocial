# Press website system

Scope: the ten public marketing routes. Asad's final brand assets, product UI, Calendar, public links, consent and data handling do not change. No application, provider or API work is included.

## Decisions

- Ghost's [product tour](https://ghost.org/) is the closest comparison: clear jobs followed by product evidence. Use the true OmniSocial screen, never a screenshot you cannot open in the app. Linear's [product canvas](https://linear.app/) demonstrates image-first proof; its dense hero is wrong for a solo planner on a phone. [GOV.UK](https://www.gov.uk/service-manual/design) informs direct wording and task outlines, not the visual identity.
- Use a warm print palette and its plum counterpart, a system serif for headings and a system sans for controls. One visual accent: violet. No webfont, new logo, animation, gradient, new screenshot or marketing claim.
- Masthead, readable opening spread, editorial chapter, display frame, route index, field, inline source, and footer are shared primitives. Features chapters with screenshots pair explanation and evidence; longer guides get a compact anchored contents bar; short pages don't.
- Local planner and server-based services are different. Do not describe the sample as live, publish without configured credentials, remove limitations, or add sign-up friction to the practice form.

## Passes

1. Lock semantic tokens, font, margin, control and contrast rules in editorial.css; preserve shared app tokens. Verify contrast mathematically under both schemes.
2. Recompose Home around copy and screenshot with a mat, focused controls, and a step-by-step path to the local draft. Verify mobile Open app, three screenshots, keyboard enlargement, status/undo and exact in-tab handoff including the fresh-user entry gate.
3. Apply reusable chapters on all nine detail routes: features, platforms, publishing, compare, pricing, FAQ, automation, changelog, roadmap. Verify section anchors, links, content and images at 320, 390 and 1440. Do not change canonical URLs or branded assets. Also exercise footer, mobile menu and light/dark toggle.
4. Verify motion/reduced-motion/no-JS, contrast, the local cache and non-marketing brand identity. The existing editorial.css URL is already in sw.js; release with the next cache revision as part of integration. No hosted provider claims or deployment by this pass.
