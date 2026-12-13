# OmniSocial — Skills aur MCP Applied

> Purani report hai (2026-12-12). Asal haal ab ISSUES-150.md aur ALL-CHECKS.md mein hai, is file ki ginati purani ho sakti hai.

Tarih: 2026-12-12. Asad ki Git collections ki har skill/MCP ko OmniSocial ke
khilaf check kiya gaya: jo relevant thi wo asal mein implement hui, jo nahi
thi us ki wajah likhi hai. Sirf naam nahi lagaya gaya.

Sources: `mcp-skills-plugins` (top 50 + installed + posts),
`video-editing-collection` (105 repos), `~/workspace/muse-tools` (36 folders),
`~/workspace/custom-skills` (17 skills), The Agency (271 agents).

## A) Asal mein implement hua

### Design
| Skill / tool | Kahan use hui | Kya implement hua |
|---|---|---|
| UI/UX Pro Max (`nextlevelbuilder/ui-ux-pro-max-skill`) | `design-tokens.css`, `DESIGN-SYSTEM.md` | Three-layer tokens primitive → semantic → component, type scale, 4pt spacing, component states |
| Unslop (`heydamir/unslop`, CC BY 4.0) | Tool + website | Graphite ramp, aik violet accent, AI labels/gradient/glow/emoji hataye, mono sirf code ke liye, sach wali copy |
| frontend-design (anthropics/skills) ke principles | Website hero, tool layout | Asymmetric hero, rows cards ki jagah, operator density, generic template nahi |
| web-design-guidelines (vercel-labs/agent-skills) ke principles | `DESIGN-CHECKLIST.md` 100 items | Focus-visible, touch target 40px (coarse pointer par 44px), input 16px mobile, aria labels, reduced-motion, forced-colors, print |
| modern-web-guidance (GoogleChrome) ke principles | Tool JS/CSS | `text-wrap: balance/pretty`, `color-scheme`, service worker + manifest (PWA), clipboard fallback, hash routing |
| style-dictionary (muse-tools) ka token tareeqa | `design-tokens.css` | Tokens aik file mein, tool/website/light theme sab wahi semantic naam use karte hain |
| lucide / radix / mantine / material-ui / ant-design (reference) | Design system faislay | Icon font nahi lagaya (halki file, emoji/label rule), component states un ke pattern par: hover/active/disabled/focus |
| Humanizer (blader/humanizer) ke principles | Website copy | Pehle shakhs ki awaz, hype alfaaz nahi, jo aadha bana hai wo aadha likha hai |
| awesome-design-md (VoltAgent) ka tareeqa | `DESIGN-SYSTEM.md` | DESIGN.md wali shakal: theme, palette roles, typography, components, do/don't, responsive |

### SEO / AEO / GEO
| Skill | Kahan | Kya |
|---|---|---|
| claude-seo (AgriciDaniel) + custom `claude-seo` | Website head, `SEO-CHECK.md` | Title/meta/canonical, OG/Twitter large image (PNG 1200x630), JSON-LD WebSite + SoftwareApplication (featureList, screenshot) + FAQPage |
| geo-optimizer + ai-visibility-audit | `llms.txt`, robots.txt | AI citation bots allowed, llms.txt mein saaf product facts, FAQ citation-friendly |
| ai-prompt-research | Tool Library prompt bank | Caption/hook/research prompts asal kaam ke hisaab se |
| competitor-analysis + competitive-landscape | `COMPETITORS.md` | 10 competitors ki qeemat/taqat/kamzori, website par sach wala muqabla |
| keyword-research + keyword-clustering | Website title/H1/copy | "free social media scheduler" cluster natural jagah par, stuffing nahi |
| seo-audit + seo-coach + seo-report + seo-project-setup | `SEO-CHECK.md` | 292 items verdict: done/partial/missing/N/A, section by section |
| seo_quality_verification | Is pass ka check | Sirf tag ki maujoodgi nahi, schema ka visible content se match, OG image asal PNG, links tootay hue check |
| link-prospecting | Roadmap (SEO-CHECK) | Backlink jagahen likhi hain, outreach live honay ke baad, abhi jhoota dawa nahi |
| local-seo | Website copy | Software hai, local business nahi; Lahore ka zikr sirf trust ke liye, GBP schema nahi lagaya |

### MCP aur connectors
| MCP | Haal |
|---|---|
| BulkPublish MCP (hosted `https://mcp.bulkpublish.com/mcp` + local `@bulkpublish/mcp-server`) | Config `mcp.local.json.example` + `MCP-CONNECT.md` mein tayyar hai; tracked `mcp.json` mein BulkPublish hai hi nahi. Tool mein Connect checklist hai. Account/password Asad ka step hai |
| Upload-Post MCP (`https://mcp.upload-post.com/mcp`) | `mcp.json` mein doosra option, DM replies ke liye documented |
| PostFast MCP (`https://mcp.postfa.st/mcp`) | `mcp.json` mein teesra option, approval flow documented |
| GitHub MCP | Repo par har change push, yehi is product ki delivery hai |
| Chrome DevTools MCP | Performance/audit tareeqa; is machine par browser nahi, is liye visual check code + smoke test se hua, sach likha hai |
| Filesystem / Git / Fetch / Sequential Thinking / Time MCP (reference servers) | Kaam ke tareeqay mein use: files parhna, diff, competitor pages, timezone (Pakistan best times, local date fix) |
| Instagram + Instagram Messages connector | Outreach module ka asal data model: brands, follow-up day 3/7, General tab rule |
| Meta Business Manager connector | Agent teams mein Meta Ads ka haal sach likha hai, paisa approval ke baghair nahi |
| Gmail connector | Outreach follow-up aur briefing ka rasta AGENTS.md mein, tool khud mail nahi bhejta |

### The Agency (271 agents) — roles jo is product par lage
Product Manager (sections/roadmap), UI Designer + Brand Guardian (tokens,
awaz), Frontend Developer (tool/website), SEO Specialist (292 checklist),
Security Engineer (XSS/import/CSP), QA (smoke test, har button/handler
check), Copywriter (English website, Roman Urdu tool), Social Media
Strategist (best times, weekly plan, outreach rules), Growth/Analytics
(approval status, evergreen, bulk schedule competitor se seekh kar).

### Video collection se jo tool mein aya
105 repos mein se OmniSocial scheduler hai, editor nahi. Jo cheez asal mein
lagi: caption templates aur prompt bank mein reel hook/shot-list walay
prompts, hashtag sets (video editing, design, AI video), best times
Reels/Shorts/TikTok ke hisaab se, media link field Drive/video ke liye.
FFmpeg/Whisper/Remotion/HyperFrames tool ke andar nahi chal sakte (browser
file hai, optional backend bhi sirf data/scheduler ke liye hai, render ke
liye nahi) — ye Creative Studio team ke peeche ka kaam hai,
AGENTS.md mein waisa hi likha hai.

## B) Relevant nahi, wajah ke saath

- **Video editing MCPs** (DaVinci, Premiere, After Effects, ffmpeg-skill,
  yt-dlp, whisper, remotion, ComfyUI, manim, three.js, GSAP, lottie,
  motion, react-spring): editor/render ka kaam hai, scheduler ke andar
  nahi chalta. Creative Studio ke liye alag rakhe hain.
- **Backend MCPs** (Firebase, Supabase, Prisma): ye nahi lagaye. Baad mein
  apna halka optional backend bana (`backend/`, Express + SQLite,
  45 endpoints, 35 tests) jo sirf tab chalta hai jab user khud chalaye;
  default waada wohi hai: koi server/login lazmi nahi, data browser mein.
- **Paid/API-key MCPs** (Replicate, ElevenLabs, Brave/Tavily/Exa/
  Firecrawl paid tiers): free-only rule. Research browser search se hui.
- **Figma MCP + figma-use**: koi Figma file is product ki nahi hai,
  design code mein tokens se hai. Figma file bane to tab lagega.
- **Context7**: koi framework/library use nahi hui, vanilla HTML/JS hai,
  docs ki zaroorat nahi pari.
- **Playwright MCP**: is machine par browser nahi mila, is liye Node
  smoke test + HTML/link/schema/contrast checks se verify kiya.
- **Notion/Slack/Google Workspace MCP**: tool ke andar koi team workspace
  nahi hai, aik bande ka tool hai. Onboarding docs repo mein hain.
- **claude-ads / claude-blog**: ads paisay wala kaam hai (approval rule),
  blog is site par nahi hai. Dono roadmap se bahir rakhe.
- **Superpowers / agent-skills / ECC / agentic-awesome-skills /
  antigravity-skills / skills.sh**: install karne walay catalog hain,
  product feature nahi. In ke principles (plan → build → verify) is
  pass mein istemal hue, poora pack install nahi kiya (safety rule).
- **TokenEconomizer**: coding agent ka plugin hai, OmniSocial ke user ke
  liye nahi. Muse mein clone hai, product mein nahi lagta.
- **job_application_runs skill**: nokri applications ke liye hai,
  OmniSocial se talluq nahi.
- **React/Tailwind/Vite/TypeScript/TanStack/shadcn/storybook (muse-tools)**:
  framework lagane se aik-file wala faida khatam ho jata. Vanilla rakha,
  tokens aur component states unhi ke pattern par hain.
- **Post wali skills jin ka repo verify nahi** (CodeHype 30, aiagently 10,
  ai.byarsh 48, sahni.ai 7): naam collections mein hain, asal repo verify
  kiye baghair install/implement nahi kiya. Jo principle saaf tha
  (marketing copy, security check, design) wo upar wali asal skills se
  pehle hi lag chuka hai.

## C) Is pass mein code mein jo naya implement hua (2026-12-12)

1. Light theme toggle tool + website, yaad rehta hai, contrast check shuda
2. PWA: `manifest.webmanifest`, `sw.js` offline cache, 192/512 icons —
   install ho sakta hai, baghair internet khulta hai
3. Delete par Undo (post, outreach, bio link), confirm ki jagah
4. Inline validation: caption limit, media link, field ke paas error,
   `aria-invalid`, focus wahi field par
5. Data safety: purana/kharab localStorage load par sanitize, storage
   bhara ho to crash ki jagah saaf message
6. Clipboard fallback (file se kholne par bhi copy chalta hai)
7. Composer draft autosave, page band ho jaye to caption wapis milta hai
8. Hash routing: `#queue`, `#calendar` waghera deep link, back button
9. Local date har jagah (UTC ki wajah se Pakistan subah date peeche ho
   jati thi), calendar month-overflow fix, overdue post par nishan
10. Bulk schedule validation: ghalat platform/date/limit wali line skip
    aur count bataya jata hai; duplicate post/brand par confirm
11. Analytics growth ab usi platform ke pichlay record se, bar par
    aria-label; followers/reach negative number nahi
12. Import se pehle confirm, export file par date, unique ids
13. Edit cancel button, edit ke darmiyan delete ho jaye to crash nahi
14. OG image asal PNG 1200x630, Twitter large card, schema featureList
15. Mobile nav par scroll ka fade ishara, headings text-wrap balance

## D) Jo ab bhi Asad ke step hain (code se nahi ho sakta)

1. BulkPublish password + social accounts OAuth connect, phir MCP publish
2. GitHub Pages on karna, phir GSC/Bing sitemap submit
3. 320px aur 200% zoom ka asal browser visual check (code se theek hai)
4. Teen PNG files (`website/og.png`, `icon-192.png`, `icon-512.png`) repo
   mein upload karna: yahan ka push tool binary file nahi bhej sakta aur
   workflow file par permission nahi mili. Files local tayyar hain,
   `make-images.py` se dobara bhi ban jati hain. GitHub web par drag-drop
   ya `gh auth login` ke baad aik push se ho jayega

## C) Complete recheck (2026-12-12, baad wala pass)

Git se dobara recheck mein ye naya use/implement verify hua:

- **Connect/team**: BulkPublish/Upload-Post/PostFast MCP table 19
  platform types ke khilaf dobara check; backend mein encrypted token
  (AES-256-GCM), refresh hook, disconnect, team roles, approval flow,
  audit log — 45 endpoints, 35 tests pass.
- **Live preview + dynamic UX**: UI/UX Pro Max aur Unslop usool par
  har platform ka preview, command palette, onboarding, drag-drop,
  live search/counts; clean, messy nahi, AI labels nahi.
- **The Agency roles** is pass mein: QA (har button/link/handler),
  Security Engineer (secret scan, token handling), Product Manager
  (requirements vs asal haal), SEO Specialist (292 checklist),
  UI Designer (100 design checklist).
- Video collection aur paid/API MCPs ka verdict waisa hi hai jo
  section B mein likha hai — scheduler ke andar render nahi hota,
  paisa approval ke baghair nahi.
- Poora haal COMPLETE-REPORT.md mein hai.

## E) @aiagently "100 Things to Install in Claude" (2026-12-12)

Source: https://www.instagram.com/p/DgvJia0CJHx/ — asal 100 wali list
comment "100" ke peeche hai, post mein nahi. Is liye list install nahi
ki; us ki categories ko apni asal installed skills se mila kar
OmniSocial check kiya. Usool wahi: 100 sab nahi, kaam ki 3-5.

| Category | Asal skill/tool jo use hua | OmniSocial mein haal |
|---|---|---|
| Design / frontend | UI/UX Pro Max, Unslop, frontend-design, web-design-guidelines, modern-web-guidance | Design tokens, clean UX, live preview, koi AI label nahi; design checklist 98/100 dono jagah |
| SEO / marketing | claude-seo, geo-optimizer, competitor skills, humanizer | SEO 292 checklist verdict, schema, sitemap, llms.txt, sach wali English copy |
| Security | Agency Security Engineer role, secret scan | CSP dono pages, noopener links, encrypted tokens, koi secret repo mein nahi |
| Testing / browser | Node test suite, QA role har button/handler | Backend tests pass, duplicate id nahi, toota link nahi, har onclick ka function mila |
| Docs / writing | Humanizer usool, docs pack | 20+ docs, counts sach, roadmap mein jhoota dawa nahi |
| Automation / MCP | BulkPublish, Upload-Post, PostFast, apna MCP server | Connect aik baar, disconnect marzi se, scheduler, analytics hook tayyar |
| Video / media | Video collection 105 repos | Scheduler ke andar render nahi hota, verdict section B mein hai |

Is pass mein naya code change zaroorat nahi para: check mein koi toota
link, duplicate id, missing handler ya secret nahi mila. Jo baqi hai
wo Asad ke step hain (section D): BulkPublish connect, GitHub Pages.

## F) Dobara check (2026-12-12 raat, Asad ke kehnay par)
Git collections ki posts/skills dobara mila kar dekhi: mcp-skills-plugins
(top 50, CodeHype Antigravity, @aiagently repos + 100 Things, @ai.byarsh 48,
@sahni.ai 7, TokenEconomizer), video-editing-collection (105 repos),
custom skills (17), The Agency (271). Relevant skills pehle se lagi hui
mileen (section A/E). Is pass mein aik asal masla mila: backend test ka
CSV formula marker purana tha (guard mazboot ho chuka tha, test peeche tha),
test theek kiya. Backend tests 360/360 pass, app.js syntax pass.
Bahar walay darwazay waisay hi hain: publish/connect/email/live analytics
asal provider par confirm nahi hue, BulkPublish account connect honay par
hi test honge. Koi naya dawa nahi jora gaya.

## Marketing redesign follow-up — 2026-12-13

- [Google Gemini Frontend Design](https://github.com/google-gemini/demolab/blob/482f4ef68d6faf4daca4443aca7a63d073f8f21d/skills/gemini-frontend-design/SKILL.md): applied as a read-only playbook. The opening now leads straight into the functional workspace preview and editor. Replaced repeated mini-cards with a flat workflow index and feature rows; removed pre-heading labels. No Gemini model was invoked.
- [Chrome Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance): applied the CSS, color, semantic controls, and responsive text guidance. Kept native disclosures and keyboard behavior rather than adding a component runtime. No dependency was added to the website.
- [Google DESIGN.md specification](https://github.com/google-labs-code/design.md): added `website/DESIGN.md` with palette roles, type, spacing, and interaction guidance. The approved wordmark is unchanged.
- [Chrome DevTools accessibility debugging](https://github.com/ChromeDevTools/chrome-devtools-mcp/tree/main/skills/a11y-debugging): used its test criteria with local Chromium and the Chrome DevTools Protocol; this does not imply an MCP integration.
- [Instagram reference](https://www.instagram.com/reel/Dg43qZMvsVB/): reviewed the public reel. The caption offers a complete six-item list in reply to a comment; no comment or message was sent. Only independently verified resources are credited. No external Stitch project was run.

Review evidence: all six pages at 320, 390, and 1440px in light and dark (36 renders), including landmarks and reduced motion, plus six keyboard-driven demo-to-Compose handoffs. The homepage mobile Lighthouse accessibility audit initially found avatar contrast and a follow-up action label mismatch; corrected both and reran it (100 on this automated check, not a full accessibility certification). The DESIGN.md linter reported zero errors or warnings.
