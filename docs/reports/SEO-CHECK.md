# OmniSocial SEO Check — Asad ki checklist se

Checklist: SEO-AUDIT-CHECKLIST.md, 292 items, 24 sections. Tarih: 2026-12-12.
Ye chhoti static site hai (website + tool, GitHub Pages), is liye bohat se items N/A hain.

**Counts: kul 292 items — done 102, partial 32, missing 22, N/A 136** (2026-12-12 local audit ke baad; pehle done 96 / partial 38 thay)

| Section | Items | Done | Partial | Missing | N/A | Note |
|---|---|---|---|---|---|---|
| 1. Setup & Measurement | 22 | 1 | 0 | 5 | 16 | GSC/GA4/Bing abhi nahi, site live honay ke baad Asad ke account se honge. Baqi analytics items tab tak N/A. |
| 2. Crawlability | 22 | 9 | 2 | 2 | 9 | robots.txt + sitemap.xml lag gaya, AI citation bots allowed. IndexNow aur log analysis GitHub Pages par nahi ho sakta. |
| 3. Indexing | 16 | 4 | 2 | 3 | 7 | Canonical website par, tool noindex (app shell hai, thin content). Indexing request GSC ke baad. |
| 4. Architecture & URLs | 12 | 6 | 1 | 0 | 5 | 2 pages, 1 click depth, saaf URL. Breadcrumb/pagination ki zaroorat nahi. |
| 5. Speed & CWV | 17 | 7 | 4 | 0 | 6 | Inline CSS, koi heavy JS/image nahi, system font. Field CWV data live honay ke baad ayega. |
| 6. Mobile/Security | 12 | 5 | 2 | 0 | 5 | Mobile responsive, HTTPS GitHub Pages se. Security headers host ke haath mein hain. |
| 7. Rendering/JS | 6 | 4 | 1 | 0 | 1 | Website ka saara content raw HTML mein hai, JS ke baghair parha ja sakta hai. |
| 8. On-Page | 16 | 13 | 1 | 0 | 2 | Title/meta keyword ke saath, aik H1, heading order, FAQ, CTA, keyword pehle 100 alfaaz mein. |
| 9. Images | 14 | 5 | 1 | 0 | 8 | Koi content image nahi, alt ka masla nahi. OG image asal PNG 1200x630 lag gayi, Twitter large card ke saath. |
| 10. Content & Keywords | 19 | 7 | 4 | 2 | 6 | Competitor gap COMPETITORS.md mein, copy asal aur gehri. Blog/cluster abhi nahi. |
| 11. Internal Linking | 11 | 6 | 1 | 0 | 4 | Nav, footer, tool aur GitHub links, koi broken/orphan nahi. |
| 12. Schema | 16 | 6 | 0 | 0 | 10 | SoftwareApplication + WebSite + FAQPage JSON-LD, visible content se match. Review schema nahi, jhooti rating nahi. |
| 13. International | 13 | 0 | 0 | 0 | 13 | Site sirf English hai, multilingual nahi. |
| 14. Off-Page | 12 | 1 | 1 | 3 | 7 | GitHub aur pixel2tech.com se link hai. Backlink outreach abhi shuru nahi. |
| 15. Local SEO | 11 | 0 | 1 | 0 | 10 | Local business nahi, software hai. Lahore ka zikr trust ke liye hai. |
| 16. E-E-A-T | 10 | 6 | 2 | 0 | 2 | Asal naam, sheher, qeemat Rs 0 saaf, kamzoriyan aur privacy page likha hai. |
| 17. Video SEO | 12 | 0 | 0 | 0 | 12 | Site par video nahi hai. |
| 18. AI Search GEO/AEO | 11 | 6 | 1 | 1 | 3 | llms.txt lag gaya, robots AI bots ko allow, FAQ citation-friendly. AI jawabon mein naam check karna baqi. |
| 19. UX | 8 | 6 | 1 | 0 | 1 | Nav saaf, jawab pehle, contrast aur focus states design system se. |
| 20. SERP Features | 11 | 5 | 2 | 1 | 3 | Favicon hai, site name schema mein. Brand SERP live honay ke baad check hoga. |
| 21. Entity | 5 | 1 | 2 | 1 | 1 | Author schema aur GitHub/pixel2tech sameAs ki bunyaad hai. Wikidata abhi nahi. |
| 22. Topical Authority | 5 | 2 | 1 | 1 | 1 | 10 competitors ka muqabla likha hai. Share of voice tracking nahi. |
| 23. Distribution | 4 | 1 | 1 | 1 | 1 | GitHub par code public hai. RSS/social announcement live honay par. |
| 24. Monitoring | 7 | 1 | 1 | 2 | 3 | Ye docs/reports/SEO-CHECK.md pehla record hai. Haftawar/monthly check live honay ke baad. |

## Is check mein fix kiya gaya
- Title keyword ke saath: "OmniSocial — Free Social Media Scheduler in One File"
- Meta description keyword + wajah, canonical, robots meta (snippet eligible)
- OG/Twitter tags mukammal, OG image asal PNG 1200x630 (website/og.png)
- JSON-LD schema: WebSite, SoftwareApplication (price 0, author), FAQPage
- Keyword pehle 100 alfaaz mein natural: "free social media scheduler"
- Semantic main landmark, footer internal links (Features/MCP/FAQ)
- robots.txt (AI citation bots allowed, sitemap line), sitemap.xml, llms.txt, 404.html
- Tool page: meta description, OG, favicon, noindex + canonical website ki taraf (app shell hai)

## Live haal (Cycle 5, 2026-12-12)

Code tayyar hai lekin GitHub Pages on karna Asad ke account se baqi hai, is liye site ko live nahi mana gaya. Sitemap submit aur pehla Search Console/Bing check Pages on honay ke baad hoga.

## Baqi kaam (live honay ke baad)
- GitHub Pages on karna (Asad), phir GSC + Bing Webmaster mein sitemap submit
- Backlinks: GitHub README, Product Hunt type jagah, apni social posts se link
- AI jawabon (ChatGPT/Perplexity) mein OmniSocial ka naam check karna

## Local audit 2026-12-12 (live honay se pehle, Issue 102 ka local hissa)

6 HTML pages (website, tool, privacy, terms, help, 404) har aik par check:
title, meta description, canonical, robots meta, OG/Twitter mukammal set,
JSON-LD parse + visible content se match, aik H1 + heading order, alt text
(content image hai hi nahi; JS preview image par alt hai), internal links
(toota hua 0), anchor targets, duplicate ids (0), lang, viewport, charset,
favicon, external links par noopener. Sitemap ke 4 URL asal files se milaye,
robots.txt aur llms.txt/llms-full.txt sach se milaye.

### Is audit mein fix kiya gaya (6 items partial se done)
- Favicon sirf data-URI tha, Google SERP mein data-URI favicon nahi aata:
  har page par asal PNG favicon (icon-192.png, tool par 512 bhi) +
  apple-touch-icon lag gaya (Crawlability + SERP Features).
- Website meta description 168 chars thi (SERP mein kat ti), 133 kar di
  (On-Page).
- Tool page par OG image/type/site_name/locale aur poora Twitter card
  missing tha, lag gaya; 404 par bhi OG/Twitter mukammal (Images).
- Privacy/Terms/Help par robots meta nahi tha aur schema bilkul nahi tha:
  teeno par robots meta (max-image-preview/snippet) + WebPage +
  BreadcrumbList JSON-LD; titles "Privacy Policy" / "Terms of Use" (Schema).
- llms.txt mein Help/Terms links missing thay; llms-full.txt mein platforms
  sirf 7 likhay thay, asal 19 platform types likh diye; dono mein naye
  features (live preview, inbox notes, client approval share link, team
  roles) aur BulkPublish ki sach had (15 platforms supported, free plan
  3 channels / roz 1 post; pehle "free tier covers 15 platforms" ghalat
  parha jata tha) website par bhi theek ki (AI Search GEO/AEO).
- Website schema featureList mein live preview, inbox, approval link aur
  team roles shamil; llms-full FAQ ka publish jawab visible FAQ/schema se
  mila diya. Sitemap update-sitemap.py se dobara bana, lastmod 2026-12-12.

### Jo sirf live honay ke baad hoga (missing 22 ki asal wajah)
- GitHub Pages on (Asad), phir GSC + Bing Webmaster verification, sitemap
  submit, indexing request, coverage/CWV field data, brand SERP check.
- IndexNow aur server log analysis: GitHub Pages par mumkin nahi (host ki had).
- Analytics (GA4 waghera): privacy page "no tracking" kehta hai, is liye
  lagana ho to pehle privacy page badalna hoga; GSC akela kaafi ho sakta hai.
- Backlinks/outreach: Product Hunt type jagah, apni social posts, pixel2tech
  se link verify; GitHub README se website link pehle se hai.
- AI jawabon (ChatGPT/Perplexity) mein OmniSocial ka naam/citation check.
- Wikidata/entity, share-of-voice tracking, haftawar/monthly monitoring
  cadence, RSS/social announcement.
- Blog/topical cluster: local ban sakta hai lekin ye content ka faisla hai,
  audit fix nahi; review schema tabhi jab asal reviews hon, jhooti rating nahi.
