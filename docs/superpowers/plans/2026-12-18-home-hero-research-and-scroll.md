# Homepage hero research and scroll-through product story

## First-screen research, 2026-12-18

| Source | What the first screen does | OmniSocial decision |
| --- | --- | --- |
| [Buffer](https://buffer.com/) | Gives a short category promise and a direct start action; follows it with labeled screenshots of Publishing and Create. | State the job immediately; pair it with actual product proof. Do not add mandatory email capture or borrowed metrics. |
| [Typefully](https://typefully.com/) | Starts with writing as the user’s job and puts sign-up choices near it. | Lead with composing and planning, but preserve OmniSocial's one-click local start and separate sign-in. |
| [Planable](https://planable.io/) | Leads with a specific collaboration outcome and an early product image, followed by concrete views. | Show a real calendar early and give each proof image a label; don't mimic partner logos or claim parity. |
| [Later Social scheduler](https://later.com/social-media-scheduler/) | Separates its scheduling product from the parent brand’s other offers and connects it to the visual planner. | Put draft, calendar, and follow-ups in one small narrative instead of stacking three unrelated pitches in the hero. |

This is an interpretation of landing-page design, not a performance claim about the competitors.

## Design and flow lock

Home hero → Start planning free → existing local first-draft choice. Sign in remains in the shared header. Try the preview continues to the editable preview on this site. Keep short action-led copy and one broad product frame, no empty effects, new logo, color system, fake testimonials, or changed app routes. On mobile use the real cropped proof below the CTA.

Replace the old text-only publishing strip with three proof-backed chapters: draft, queue, and outreach. On desktop, a compact chapter index stays in view and marks the current step. On mobile it stays in the document flow. Native anchors work without JavaScript. Nonessential scroll cues use the same [UI Animation reference](https://github.com/mblode/agent-skills/blob/7b74130f899bf71303eb177470d6a0b116a6038c/skills/ui-animation/references/scroll-animations.md): IntersectionObserver, once per proof image, visible initial content, reduced-motion opt-out, no pinned content or scroll takeover. Keep real provider limits visible where the flow discusses delivery.

## Audit and recheck
- The initial centered hero redesign moved the meaningful calendar item to y=900 at 1440px. The first-proof test caught it. The adjusted picture crop brings the actual example item to y=677 while preserving the full screenshot in Enlarge; 320px and 390px also passed (y=653 and y=609).
- 5 scroll/hero browser cases passed at 320, 390, 1024 and 1440, including no JavaScript and reduced motion. Real images decoded and were not blocked by motion. Native chapter links, scroll-driven chapter state, scrolling back and onward beyond the section passed. 5 website-to-app onboarding cases passed with the rebuilt hero, along with 6 frontage contracts and 7 strict workflow checks (301 OpenSpec items).
- No external script, traffic or package was added. Local/fixture proof does not certify a hosted sign-in or live publishing.
