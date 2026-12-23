// Ready-made funnels: steps with short text, what each stage means, first follow-ups and one suggested post.
// Words in [brackets] are for the owner to fill in. Follow-ups are reminders only, nothing is sent from here.
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const escH = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const newId = prefix => prefix + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const SITES = "sm-sites", MAX_PROJECTS = 100;

  // Block: [type, heading, body, button]. next: a web address ("url"), "whatsapp", "none", or nothing for the step below.
  const TEMPLATES = [
    {
      id: "guide", name: "Free guide by comment", from: "Instagram or Facebook comments",
      about: "People comment one word on your post and get the link to your guide.",
      steps: [
        { title: "Get the guide", seo: "Get the free [topic] guide by email or WhatsApp.", blocks: [
          ["hero", "Get the free [topic] guide", "A short guide for [who it is for]. It shows how to [the one result they want].", "Send me the guide"],
          ["form", "Where should we send it?", "Leave your name and your email or WhatsApp. We send the guide and answer your questions.", "Send me the guide"]] },
        { title: "Thank you", seo: "Your guide and what to do next.", next: "none", blocks: [
          ["hero", "Your guide is ready", "Open it here: [link to your guide]. Have a question? Reply to our message."],
          ["features", "Start with these", "[First thing to do] | [Second thing to do] | [Third thing to do]"]] }
      ],
      stages: { lead: "Asked for the guide", qualified: "Answered your message", proposal: "Has your price", customer: "Paid" },
      plan: [
        ["lead", 1, "Hi {name}, did the guide open fine? Which part is useful for you?"],
        ["lead", 3, "Hi {name}, are you working on [topic] right now? Tell me where you are and I will point you to the right page."],
        ["qualified", 2, "Hi {name}, from what you told me I can help with [service]. Would you like a price?"],
        ["proposal", 2, "Hi {name}, did you have time to look at the price? I can answer any question here."],
        ["proposal", 5, "Hi {name}, should I keep this open for you or close it for now? Both are fine."],
        ["customer", 14, "Hi {name}, how is it going so far? If you are happy with it, a short review would help us."]
      ],
      post: { platform: "Instagram", words: "GUIDE", text: "Free guide: [topic] for [who it is for].\n\nIt shows how to [the one result they want].\n\nComment GUIDE and we will send you the link.", message: "Hi {{username}}, here is the guide you asked for." }
    },
    {
      id: "call", name: "Booking a call", from: "Posts, bio link and messages",
      about: "People leave their details, then pick a time in your calendar.",
      steps: [
        { title: "Book a call", seo: "Book a free [length] minute call about [topic].", blocks: [
          ["hero", "Book a [length] minute call", "We look at [their problem] together and you leave with a clear next step.", "Book my call"],
          ["features", "What we talk about", "Where you are now | What is in the way | What to do first"],
          ["form", "Tell us who is calling", "Leave your name and your email or WhatsApp. You pick the time on the next page.", "Choose a time"]] },
        { title: "Pick a time", seo: "Choose a time for your call.", next: "url", blocks: [
          ["cta", "Choose a time that suits you", "Our calendar opens in a new page. Times show in your own time zone.", "Open the calendar"]] }
      ],
      stages: { lead: "Asked for a call", qualified: "Call is booked", proposal: "Has your offer", customer: "Said yes" },
      plan: [
        ["lead", 1, "Hi {name}, I saw you want a call. Here is the calendar again: [calendar link]. Which day suits you?"],
        ["lead", 3, "Hi {name}, would it be easier if I suggest two times? Tell me which days are good."],
        ["qualified", 1, "Hi {name}, thanks for booking. Please send me [what you need before the call] before we talk."],
        ["proposal", 2, "Hi {name}, did you have time to read the offer? What is still open for you?"],
        ["proposal", 6, "Hi {name}, should I hold your start date or give it free? Both are fine."],
        ["customer", 14, "Hi {name}, how are the first weeks for you? Is there anything we should change?"]
      ],
      post: { platform: "Instagram", words: "CALL", text: "Stuck with [their problem]?\n\nWe take [number] free calls this month. In [length] minutes we look at your case and tell you what to do first.\n\nComment CALL and we will send you the link.", message: "Hi {{username}}, here is the page to book your call." }
    },
    {
      id: "price", name: "Service price request", from: "Posts, ads, outreach and messages",
      about: "People tell you what they need and you answer with a price.",
      steps: [
        { title: "Ask for a price", seo: "Tell us what you need and get a price for [service].", blocks: [
          ["hero", "Get a price for [service]", "Tell us what you need. You get a clear price within [number] working days.", "Ask for a price"],
          ["features", "What we do", "[Service one] | [Service two] | [Service three]"],
          ["form", "What do you need?", "Leave your name and your email or WhatsApp. We ask for the details in our first message.", "Ask for a price"]] },
        { title: "Request received", seo: "What happens after your price request.", next: "none", blocks: [
          ["hero", "We have your request", "We read every request ourselves and write back within one working day."],
          ["features", "What happens next", "We ask one or two questions | You get a written price | You decide, with no pressure"],
          ["faq", "Common questions", "How long does the work take? [Your answer] | Can I change the plan later? [Your answer]"]] }
      ],
      stages: { lead: "Asked for a price", qualified: "Told you what they need", proposal: "Has your price", customer: "Said yes" },
      plan: [
        ["lead", 1, "Hi {name}, thanks for asking for a price. What do you need, and by when?"],
        ["lead", 3, "Hi {name}, I can give you a price as soon as I know [the one detail you need]. Can you tell me?"],
        ["qualified", 1, "Hi {name}, I am working on your price. Is there a budget I should keep in mind?"],
        ["proposal", 2, "Hi {name}, did you have time to look at the price? I can explain any line."],
        ["proposal", 6, "Hi {name}, is this still open for you? If the time is not right, tell me and I will ask again later."],
        ["customer", 14, "Hi {name}, are you happy with the work so far? A short review would help us."]
      ],
      post: { platform: "Instagram", words: "PRICE", text: "What does [service] cost?\n\nIt depends on [the main thing that changes the price]. Tell us what you need and you get a written price within [number] working days.\n\nComment PRICE and we will send you the link.", message: "Hi {{username}}, tell us what you need here and we send you a price." }
    },
    {
      id: "webinar", name: "Webinar or workshop", from: "Posts, ads and email",
      about: "People save a seat, get your reminders and see your offer after the event.",
      steps: [
        { title: "Save your seat", seo: "Save your seat for [event name] on [date].", blocks: [
          ["hero", "[Event name]", "Live on [date] at [time]. For [who it is for].", "Save my seat"],
          ["features", "What you will learn", "[First point] | [Second point] | [Third point]"],
          ["form", "Save your seat", "Leave your name and your email or WhatsApp. We send you the link to join.", "Save my seat"]] },
        { title: "Seat saved", seo: "Your seat is saved. What to do before the event.", next: "none", blocks: [
          ["hero", "Your seat is saved", "We start on [date] at [time]. We send you the link to join before we start."],
          ["features", "Before we start", "Put the date in your calendar | Write down your questions | Have pen and paper ready"]] },
        { title: "Offer after the event", seo: "The offer from [event name].", next: "whatsapp", blocks: [
          ["hero", "Thank you for joining", "Here is the offer we talked about. It is open until [date]."],
          ["pricing", "[Offer name]: [price]", "[What is included] | [What is included] | [How it starts]", "Ask on WhatsApp"]] }
      ],
      stages: { lead: "Saved a seat", qualified: "Joined the event", proposal: "Has the offer", customer: "Bought" },
      plan: [
        ["lead", 0, "Hi {name}, your seat for [event name] is saved. It is on [date] at [time]. What would you like to learn?"],
        ["lead", 3, "Hi {name}, a reminder: [event name] is on [date] at [time]. The link to join is [link]."],
        ["qualified", 1, "Hi {name}, thank you for joining. What was the most useful part for you?"],
        ["proposal", 1, "Hi {name}, here is the offer from the event: [offer link]. Do you have a question about it?"],
        ["proposal", 3, "Hi {name}, the offer closes on [date]. Shall I keep a place for you?"],
        ["customer", 7, "Hi {name}, did everything start well for you?"]
      ],
      post: { platform: "Instagram", words: "SEAT", text: "[Event name], live on [date] at [time].\n\nYou will learn [first point] and [second point]. It is free and takes [length] minutes.\n\nComment SEAT and we will send you the link.", message: "Hi {{username}}, save your seat here." }
    },
    {
      id: "discount", name: "Discount code for a shop", from: "Posts, stories and ads",
      about: "People leave their contact and get a code for their first order.",
      steps: [
        { title: "Get your code", seo: "Get [number]% off your first order at [shop name].", blocks: [
          ["hero", "[Number]% off your first order", "For new customers of [shop name]. The code works until [date].", "Get my code"],
          ["features", "Good to know", "Works on [which products] | One code for each customer | Delivery in [number] days"],
          ["form", "Where should we send it?", "Leave your name and your email or WhatsApp. You see the code on the next page.", "Get my code"]] },
        { title: "Your code", seo: "Your discount code for [shop name].", next: "url", blocks: [
          ["cta", "Your code: [CODE]", "Type it in at the checkout before [date].", "Go to the shop"]] }
      ],
      stages: { lead: "Has the code", qualified: "Asked about a product", proposal: "Has an order link", customer: "Ordered" },
      plan: [
        ["lead", 1, "Hi {name}, did the code work for you? If you are not sure about the size or colour, ask me here."],
        ["lead", 4, "Hi {name}, your code [CODE] works until [date]. Is there something you are looking for?"],
        ["qualified", 1, "Hi {name}, do you still have a question about [product]?"],
        ["proposal", 1, "Hi {name}, your order link is still open: [link]. Can I help with anything?"],
        ["customer", 10, "Hi {name}, did your order arrive well? A photo or a short review would make our day."]
      ],
      post: { platform: "Instagram", words: "CODE", text: "[Number]% off your first order at [shop name], until [date].\n\nWorks on [which products].\n\nComment CODE and we will send it to you.", message: "Hi {{username}}, get your code here." }
    },
    {
      id: "whatsapp", name: "WhatsApp order", from: "Bio link, posts and WhatsApp status",
      about: "People see what you sell and send the order in a WhatsApp chat.",
      steps: [
        { title: "What we sell", seo: "[Shop name]: what we sell and what it costs.", blocks: [
          ["hero", "Order from [shop name]", "Choose what you want and send us a message. We answer from [opening time] to [closing time].", "How to order"],
          ["pricing", "Our prices", "[Product one]: [price] | [Product two]: [price] | [Product three]: [price]", "How to order"]] },
        { title: "Order in WhatsApp", seo: "How to order from [shop name] in WhatsApp.", next: "whatsapp", blocks: [
          ["features", "How it works", "Send the product name and your address | We confirm the price and delivery day | You pay by [how people pay]"],
          ["cta", "Ready to order?", "The button opens a chat with us.", "Open WhatsApp"]] }
      ],
      stages: { lead: "Sent a message", qualified: "Chose a product", proposal: "Has the total price", customer: "Paid" },
      plan: [
        ["lead", 1, "Hi {name}, thanks for your message. Which product would you like, and where should we deliver?"],
        ["qualified", 1, "Hi {name}, shall I prepare your order? I only need your address."],
        ["proposal", 1, "Hi {name}, your order is ready to go. You can pay by [how people pay]."],
        ["customer", 5, "Hi {name}, did your order arrive well? Tell me if anything was not right."]
      ],
      post: { platform: "Instagram", words: "ORDER", text: "New at [shop name]: [product one] for [price].\n\nOrder in WhatsApp and we deliver in [number] days.\n\nComment ORDER and we will send you the link.", message: "Hi {{username}}, see our prices and order here." }
    }
  ];

  const slugOf = t => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "step";

  // Same saved format as "New funnel" in the Sites editor.
  function buildProject(tpl, names) {
    let name = tpl.name;
    for (let n = 2; names.has(name.toLowerCase()); n++) name = tpl.name + " " + n;
    const chat = window.OmniWhatsAppHub?.link?.() || "";
    return {
      id: newId("fun"), name, kind: "funnel", domain: "", accent: "#6d28d9", versions: [],
      pages: tpl.steps.map(step => ({
        id: newId("pg"), title: step.title, slug: slugOf(step.title), seoDesc: step.seo, mode: "visual", leads: 0,
        blocks: step.blocks.map(([type, heading, body, cta = ""]) => ({ id: newId("b"), type, heading, body, cta, ...(type === "form" ? { formAction: "" } : {}) })),
        next: step.next === "whatsapp" ? "url:" + chat : step.next === "url" ? "url:" : step.next || "",
        customHtml: "", customCss: "", customJs: ""
      }))
    };
  }

  function create(id) {
    const tpl = TEMPLATES.find(t => t.id === id), sites = window.OmniSites, flow = window.OmniFunnelFlow;
    if (!tpl || !sites || !flow) return false;
    if ($("site-form-review")?.dataset.unsaved) { toast("Copy your unsaved changes in Edit first, then start a new funnel."); return false; }
    const before = localStorage.getItem(SITES);
    let list = sites.load();
    // The example funnel of an empty app is not kept, unless people were already added to it.
    if (before === null || before === "[]") list = list.filter(p => window.OmniContacts?.funnelContacts?.(p).length);
    if (list.length >= MAX_PROJECTS) { toast("You have 100 projects. Delete one you no longer use, then try again."); return false; }
    const proj = buildProject(tpl, new Set(list.map(p => p.name.trim().toLowerCase())));
    const saved = sites.addProject(proj, { view: "flow", fresh: true, keep: p => list.some(x => x.id === p.id) });
    if (!saved) return false;
    flow.savePlan(saved.id, plan => {
      plan.on = true;
      plan.since = Date.now();
      plan.steps = tpl.plan.map(([stage, day, text]) => ({ id: newId("fu"), stage, day, text }));
      plan.stages = tpl.stages;
      plan.post = tpl.post;
    });
    sites.openProject(saved.id, "flow");
    toast("“" + saved.name + "” is ready. Fill in the words in [brackets].");
    return true;
  }

  const stepLine = tpl => `<ol class="ft-steps" aria-label="Steps">${tpl.steps.map((s, i) => `<li><span aria-hidden="true">${i + 1}</span>${escH(s.title)}</li>`).join("")}</ol>`;
  function card(tpl) {
    const hero = tpl.steps[0].blocks[0];
    return `<li class="ft-card"><div class="ft-mini" aria-hidden="true"><b>${escH(hero[1])}</b><i></i><i></i><span>${escH(hero[3] || "")}</span></div>
      <div class="ft-main"><h3>${escH(tpl.name)}</h3><p>${escH(tpl.about)}</p>${stepLine(tpl)}
        <p class="ft-meta">${tpl.plan.length} follow-up reminders and a post with Comment to DM. From: ${escH(tpl.from)}.</p></div>
      <button type="button" class="ghost" data-ft-use="${tpl.id}" aria-label="Use ${escH(tpl.name)}">Use this</button></li>`;
  }
  const cards = () => `<ul class="ft-list">${TEMPLATES.map(card).join("")}</ul>`;

  // Shown in the Flow tab while nothing has been saved yet.
  function offer() {
    return `<section class="ft-offer" aria-labelledby="ft-offer-title"><h2 id="ft-offer-title">Start with a ready-made funnel</h2>
      <p class="hintline">Steps, short texts, stages and follow-up reminders. Change every word later. Or build your own from the example below.</p>${cards()}</section>`;
  }

  function open() {
    let d = $("ft-dialog");
    if (!d) {
      document.body.insertAdjacentHTML("beforeend", `<dialog class="ask ff-dialog ft-dialog" id="ft-dialog" aria-labelledby="ft-title"><div class="ask-pad">
        <h2 class="sectitle nomargin" id="ft-title" tabindex="-1">Ready-made funnels</h2><p class="hintline">Pick the one closest to your offer. You can change every step and every word.</p>
        <div class="ff-dialog-body">${cards()}</div><div class="row ff-dialog-acts"><button type="button" class="ghost" id="ft-close">Cancel</button></div></div></dialog>`);
      d = $("ft-dialog");
      $("ft-close").addEventListener("click", () => d.close());
      d.addEventListener("click", e => { if (e.target === d) d.close(); });
    }
    d.showModal();
    d.querySelector(".ff-dialog-body").scrollTop = 0;
    $("ft-title").focus({ preventScroll: true });
  }

  document.addEventListener("click", e => {
    const b = e.target instanceof Element && e.target.closest("[data-ft-use],[data-ft-open]");
    if (!b) return;
    if (b.hasAttribute("data-ft-open")) {
      const menu = $("site-new-project");
      if (menu) menu.open = false;
      return open();
    }
    $("ft-dialog")?.close();
    create(b.dataset.ftUse);
  });

  function mountMenu() {
    const box = document.querySelector("#site-new-project .site-project-choices");
    if (!box || $("site-new-ready")) return;
    box.insertAdjacentHTML("afterbegin", `<div><button type="button" class="plain" id="site-new-ready" data-ft-open>Ready-made funnel</button>
      <p class="hintline">Free guide, booking, price request and more, with texts and reminders.</p></div>`);
  }

  window.OmniFunnelTemplates = { list: () => TEMPLATES.map(({ id, name, about }) => ({ id, name, about })), create, open, offer, mountMenu };
})();
