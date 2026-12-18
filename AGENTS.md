# OmniSocial — AI Agent Teams Plan

Before editing the workspace, read the [product handbook](docs/product/README.md), especially the latest [owner feedback](docs/product/FEEDBACK.md) and [progress](docs/product/PROGRESS.md). Update the matching Markdown and QA evidence with the code change.
For each OmniSocial request, record the owner prompt in docs/product/FEEDBACK.md without secrets or personal data. Recheck relevant behavior and document evidence and remaining gaps with each batch.
Keep root CHANGES.md separate from the owner prompt log. For each batch explain what changed, why, how it works, how to use it, tests, release needs and limits.


## Product development gate

Follow the [owner-approved build and skill playbook](docs/product/OWNER-BUILD-PLAYBOOK.md). shadcn/ui is final; UI/UX Pro Max is a layout and consistency review, not a component system.

Before changing user flows, app UI, API contracts, or storage, follow [the project workflow](tools/product-workflow/README.md): Superpowers plan, UI/UX Pro Max review where applicable, OpenSpec proposal and strict validation, then incremental implementation and end-to-end verification. Preserve existing features and record local versus hosted evidence separately.

Idea source: Instagram reel @nodzconnected.ai — "24 AI marketing agents"
(Market Research, Growth Planner, Creative Studio, Meta Ads, Outreach teams).

OmniSocial ke liye is idea ko 5 teams mein rakha gaya hai. Har team ke neeche
likha hai ke Asad ke maujooda system mein kya pehle se hai aur kya banana baqi hai.
Sach: tool ke andar "Agents" section nahi hai. Ye 5 teams website par asal haal (kya chal raha hai, kya plan hai) ke saath dikhti hain, aur ye file un ka plan hai.

## 1. Market Research Agents
Kaam: roz subah 9 baje trend, competitor aur viral content scan. Aaj kya chal
raha hai, konsi reel/post viral hai, competitor kya kar raha hai — short report.

- Pehle se hai:
  - Daily assistant briefing (roz 9:00 AM PKT) jo mail, jobs aur kaam ka haal deti hai
  - The Agency ke 271 specialist agents (research/strategy walay included)
  - Instagram connector se posts/reels check karna
- Banana baqi hai:
  - Roz 9 baje wali khaas social trend/competitor scan job
  - Report ko OmniSocial dashboard par dikhana
  - Competitor list (Pixel2Tech aur personal brand ke competitors)

## 2. Growth Planner Agents
Kaam: haftay ka content plan banana, best post times, konsi post kab aur kis
platform par jaye, growth ke hisaab se plan badalna.

- Pehle se hai:
  - OmniSocial mein weekly content plan aur best times table
  - Analytics tracker (followers/reach record + bar graph)
  - The Agency ke content/social strategy agents
- Banana baqi hai:
  - Analytics data se seekh kar plan khud suggest karna
  - Har brand ke liye alag plan (@asadf_creations, @pixel_2tech, @candybra.store, @icon.1q)
  - MCP connect honay par plan ko seedha schedule mein badalna

## 3. Creative Studio Agents
Kaam: ad designer, reel editor aur copywriter agents. Caption, hook, script,
design ideas aur reel concepts aik jagah.

- Pehle se hai:
  - The Agency ke 271 agents (design, copywriting, social media specialists)
  - OmniSocial mein caption templates, hashtag bank aur AI prompt bank
  - Video editing collection (105 repos: Whisper, FFmpeg, Remotion, HyperFrames waghera)
  - Claude/Antigravity skills collections
- Banana baqi hai:
  - Tool ke andar aik click par caption/hook generate karna
  - Reel script aur shot list banana composer ke andar
  - Design templates/media library tool mein jorna

## 4. Meta Ads Agents
Kaam: Facebook/Instagram ads banana, budget set karna, results dekhna aur
behtar ad suggest karna.

- Pehle se hai:
  - Meta Business Manager / Meta Ads connector (ad accounts, campaigns, spend,
    results parhna aur paused campaigns banana)
  - Pixel2Tech ke Facebook Page aur Instagram accounts
- Banana baqi hai:
  - Asad ka ad account connect/verify karna
  - Pehli test campaign (paused) bana kar review karwana
  - Ads results ko OmniSocial analytics mein dikhana
  - Note: paisa kharch karnay wali koi bhi action Asad ki approval ke baghair nahi hogi

## 5. Outreach Agents
Kaam: brands ko Instagram DM, WhatsApp aur email outreach, follow-up
reminders aur reply tracking.

- Pehle se hai:
  - Roz Instagram outreach job: 20 brands/day (10 @asadf_creations + 10 @pixel_2tech),
    brands only, English DM, website ka asal masla name karna, General tab rule
  - OmniSocial outreach module: brand list, status (sent/followup/replied),
    day 3+ aur day 7+ follow-up due warnings
  - Gmail connector email outreach/replies ke liye
- Banana baqi hai:
  - WhatsApp outreach jorna (Asad ki approval aur sahi tareeqay se)
  - Reply tracking ko tool mein auto update karna
  - Konsi brand type jawab deti hai, us hisaab se targeting behtar karna

## Rules (har team par laagu)
- Free tools only, koi paid subscription nahi
- Client ki information kabhi istemal nahi, kisi client ko contact nahi
- LinkedIn assistant istemal nahi karega (Asad ka rule)
- Outreach sirf brands/companies ko, influencers ko nahi
- Paisa kharch ya bahar message bhejna Asad ki approval se
- Reports short Roman Urdu bullet points mein
