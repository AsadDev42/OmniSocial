// New funnels: from a goal and a few answers (finished pages), or from a text template with words in [brackets] to fill in.
// Both bring the stages, first follow-ups and one suggested post. Follow-ups are reminders only, nothing is sent from here.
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

  // The projects that stay when a new one is added, or null when there is no room.
  function roomFor() {
    if ($("site-form-review")?.dataset.unsaved) { toast("Copy your unsaved changes in Edit first, then start a new funnel."); return null; }
    const before = localStorage.getItem(SITES);
    let list = window.OmniSites.load();
    // The example funnel of an empty app is not kept, unless people were already added to it.
    if (before === null || before === "[]") list = list.filter(p => window.OmniContacts?.funnelContacts?.(p).length);
    if (list.length >= MAX_PROJECTS) { toast("You have 100 projects. Delete one you no longer use, then try again."); return null; }
    return list;
  }
  function startPlan(id, steps, stages, post) {
    window.OmniFunnelFlow.savePlan(id, plan => {
      plan.on = true;
      plan.since = Date.now();
      plan.steps = steps.map(([stage, day, text]) => ({ id: newId("fu"), stage, day, text }));
      plan.stages = stages;
      plan.post = post;
    });
  }
  function create(id) {
    const tpl = TEMPLATES.find(t => t.id === id), sites = window.OmniSites;
    if (!tpl || !sites || !window.OmniFunnelFlow) return false;
    const list = roomFor();
    if (!list) return false;
    const proj = buildProject(tpl, new Set(list.map(p => p.name.trim().toLowerCase())));
    const saved = sites.addProject(proj, { view: "flow", fresh: true, keep: p => list.some(x => x.id === p.id) });
    if (!saved) return false;
    startPlan(saved.id, tpl.plan, tpl.stages, tpl.post);
    sites.openProject(saved.id, "flow");
    toast("“" + saved.name + "” is ready. Fill in the words in [brackets].");
    return true;
  }

  /* ---- Start from a goal: a few questions, then finished pages ----
     Every text comes from the answers. A part without an answer is left out, so no page shows filler. */
  const block = (type, more) => ({ id: newId("b"), type, heading: "", body: "", ...more });
  const page = (title, blocks, more) => ({ id: newId("pg"), title, slug: slugOf(title), seoDesc: "", mode: "visual", leads: 0, blocks, customHtml: "", customCss: "", customJs: "", ...more });
  const lines = value => String(value || "").split(/\r?\n/).map(x => x.trim()).filter(Boolean).slice(0, 8);
  const sentence = value => { const t = String(value || "").trim(); return !t ? "" : /[.?]$/.test(t) ? t : t + "."; };
  const lower = value => /^[A-Z][a-z]/.test(value) ? value[0].toLowerCase() + value.slice(1) : value;
  const dayOf = value => { const d = new Date(value); return Number.isNaN(+d) ? "" : d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }); };
  const hourOf = value => { const d = new Date(value); return Number.isNaN(+d) ? "" : d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }); };
  const phoneOf = value => { const t = String(value || "").trim().replace(/^00/, "+"), digits = t.replace(/\D/g, ""); return /^\+?[\d\s().-]+$/.test(t) && digits.length >= 8 && digits.length <= 15 && !/^0/.test(digits) ? "+" + digits : ""; };
  const mailOf = value => /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/.test(String(value || "").trim()) ? String(value).trim() : "";
  const webOf = value => { const t = String(value || "").trim(); if (!t) return ""; try { const u = new URL(/^https?:\/\//i.test(t) ? t : "https://" + t); return /^https?:$/.test(u.protocol) && /\.[a-z]{2,}$/i.test(u.hostname) ? u.href : ""; } catch { return ""; } };
  const listOf = value => lines(value).map(title => ({ title, text: "" }));
  const pricesOf = value => lines(value).map(line => { const at = line.lastIndexOf(":"); return at > 0 ? { title: line.slice(0, at).trim(), price: line.slice(at + 1).trim(), text: "" } : { title: line, price: "", text: "" }; });
  const chat = (a, heading, message) => a.phone ? [block("whatsapp", { heading, cta: "Chat on WhatsApp", phone: a.phone, message })] : [];
  const steps3 = (heading, ...rows) => block("steps", { heading, items: rows.map(([title, text = ""]) => ({ title, text })) });
  const ask = (a, heading, cta, body, extra = []) => block("form", { heading, body, cta, formAction: a.dest, fields: [
    { type: "name", label: "Name", required: true },
    a.phone ? { type: "phone", label: "WhatsApp number", required: true } : { type: "email", label: "Email", required: true }, ...extra] });
  const answerBy = a => a.phone ? "on WhatsApp" : "by email";
  const forWhom = a => a.who ? `Made for ${lower(a.who).replace(/[.]$/, "")}. ` : "";

  // Question: [key, label, example, more]
  const Q = {
    name: ["name", "Your business name", "Bright Studio", { need: "Type the name people know you by." }],
    contact: ["contact", "Your WhatsApp number or email", "+92 300 1234567", { need: "Type a number or an email address, so people can reach you.", hint: "A number needs its country code" }],
    who: ["who", "Who is it for? (optional)", "Small cafés and restaurants"]
  };
  const GOALS = [
    { id: "leads", name: "Leave their details", about: "They get something free and you get a contact", accent: "#6d28d9", style: "", cta: "Send it to me",
      ask: [Q.name, ["offer", "What do they get for free?", "30 day content plan", { need: "Say what people get." }], Q.who, ["gets", "What is inside? One point per line", "30 post ideas\nBest time for every post\nCaptions to copy", { rows: 3 }], Q.contact],
      pages: a => [
        page("Get it", [
          block("hero", { heading: a.offer, body: forWhom(a) + `Leave your details and we send it to you ${answerBy(a)}.`, side: "form" }),
          ask(a, "Where should we send it?", "Send it to me", ""),
          ...(a.gets.length ? [block("features", { heading: "What is inside", layout: "list", items: listOf(a.gets.join("\n")) })] : []),
          block("image", { image: a.pic, alt: a.offer, size: "medium" }),
          steps3("How it works", ["You leave your details"], ["We send it to you", answerBy(a) === "by email" ? "Look in your inbox, and in spam to be sure." : "It arrives in your WhatsApp chat."], ["You ask us anything", "We read every message ourselves."])
        ], { seoDesc: `${a.offer} from ${a.name}. Leave your details and get it ${answerBy(a)}.` }),
        page("Thank you", [
          block("hero", { heading: "Thank you, it is on its way", body: `We send “${a.offer}” ${answerBy(a)}, usually on the same day.` }),
          steps3("Until then", ["Save our number or address", "So our message does not get lost."], ["Think of one question", "We answer it with your copy."]),
          ...chat(a, "Do you need it now?", `Hi, please send me: ${a.offer}`)
        ], { role: "thanks", seoDesc: "What happens next.", next: "none" })],
      stages: { lead: "Asked for it", qualified: "Answered you", proposal: "Has your price", customer: "Paid" },
      plan: a => [["lead", 0, `Hi {name}, here is what you asked for: ${a.offer}. Did it open fine?`], ["lead", 3, "Hi {name}, which part was useful for you?"], ["qualified", 2, "Hi {name}, from what you told me I can help with this. Would you like a price?"], ["proposal", 3, "Hi {name}, did you have time to look at the price? I can answer any question here."], ["customer", 14, "Hi {name}, how is it going so far? If you are happy with it, a short review would help us."]],
      post: a => ["SEND", `Free: ${a.offer}${a.who ? ", for " + lower(a.who) : ""}.${a.gets.length ? "\n\nInside:\n" + a.gets.map(x => "- " + x).join("\n") : ""}\n\nComment SEND and we message you the link.`, "Hi {{username}}, here is the page to get it."] },
    { id: "call", name: "Book a call", about: "They choose a time, you come prepared", accent: "#0f766e", style: "studio", cta: "Book a call",
      ask: [Q.name, ["offer", "What is the call about?", "Plan your brand’s first 90 days", { need: "Say what the call is about." }], Q.who, ["gets", "What do they know after the call? One point per line", "What to post first\nWhat it costs\nWho does what", { rows: 3 }], ["place", "Your calendar link (optional)", "cal.com/yourname", { type: "url" }], Q.contact],
      pages: a => [
        page("Book a call", [
          block("hero", { heading: a.offer, body: forWhom(a) + "Book a short call with us. You leave with a clear next step, even if we do not work together.", cta: "Book a call", to: "form", side: "left", image: a.pic, alt: "A calendar with one day marked" }),
          ...(a.gets.length ? [block("features", { heading: "After the call you know", items: listOf(a.gets.join("\n")) })] : []),
          ask(a, "Who is calling?", a.link ? "Choose a time" : "Ask for a time", a.link ? "On the next page you choose the time." : `We write to you ${answerBy(a)} with two times to choose from.`, [{ type: "text", label: "What should we know before the call?", required: false }]),
          block("faq", { heading: "Good to know", items: [{ title: "What does it cost?", text: "The call is free." }, { title: "What should I prepare?", text: "Nothing special. A link to your page or two photos help." }] })
        ], { seoDesc: `${a.offer}. Book a free call with ${a.name}.` }),
        ...(a.link ? [page("Pick a time", [block("booking", { heading: "Choose a time that suits you", body: "The calendar shows every open time in your own time zone.", cta: "Open the calendar", url: a.link })], { role: "booking", seoDesc: "Choose a time in our calendar.", next: "none" })]
          : [page("Thank you", [block("hero", { heading: "Thank you, we have your request", body: `We write to you ${answerBy(a)} with two times to choose from.` }), ...chat(a, "Do you want to talk sooner?", "Hi, I just asked for a call on your page.")], { role: "thanks", seoDesc: "What happens next.", next: "none" })])],
      stages: { lead: "Asked for a call", qualified: "Call is booked", proposal: "Has your offer", customer: "Said yes" },
      plan: a => [["lead", 1, `Hi {name}, thanks for asking for a call.${a.link ? " Here is the calendar again: " + a.link + " Which day suits you?" : " Which day suits you, and at what time?"}`], ["lead", 3, "Hi {name}, would it be easier if I suggest two times?"], ["qualified", 1, "Hi {name}, thanks for booking. Is there anything I should look at before we talk?"], ["proposal", 2, "Hi {name}, did you have time to read the offer? What is still open for you?"], ["customer", 14, "Hi {name}, how are the first weeks for you? Is there anything we should change?"]],
      post: a => ["CALL", `${sentence(a.offer)}\n\n${a.gets.length ? "In a short free call we answer:\n" + a.gets.map(x => "- " + x).join("\n") : "Book a short free call and leave with a clear next step."}\n\nComment CALL and we message you the link.`, "Hi {{username}}, here is the page to book your call."] },
    { id: "sell", name: "Buy a product", about: "They see the price and order from you", accent: "#c2410c", style: "bold", cta: "Order now",
      ask: [Q.name, ["offer", "What do you sell?", "Honey gift box", { need: "Say what you sell." }], ["price", "Price", "Rs 3,500", { need: "Type the price people pay." }], Q.who, ["gets", "What is included? One point per line", "Three jars, 250 g each\nWooden box\nDelivery in the city", { rows: 3 }], Q.contact],
      pages: a => [
        page("Order", [
          block("hero", { intro: a.price, heading: a.offer, body: forWhom(a) + (a.gets[0] ? sentence(a.gets.slice(0, 3).join(", ")) : "Order in a minute. We confirm the total before you pay."), cta: "Order now", to: "form", side: "left", image: a.pic, alt: `${a.offer}, ${a.price}` }),
          block("pricing", { heading: "What you get", cta: "Order now", to: "form", items: [{ title: a.offer, price: a.price, note: "", text: a.gets.join("\n") }] }),
          ask(a, "Your order", "Send my order", `We confirm the total and the delivery day ${answerBy(a)}. You pay after that.`, [{ type: "number", label: "How many", required: true }, { type: "message", label: "Delivery address", required: true }]),
          steps3("What happens next", ["You send the order"], ["We confirm it", "With the total and the day it arrives."], ["You pay and receive it"])
        ], { seoDesc: `${a.offer} from ${a.name} for ${a.price}. Order in a minute.` }),
        page("Order received", [
          block("hero", { heading: "Thank you, we have your order", body: `We write to you ${answerBy(a)} to confirm the total, the delivery day and how you pay.` }),
          ...chat(a, "Do you want to change something?", `Hi, I just ordered: ${a.offer}`)
        ], { role: "thanks", seoDesc: "What happens after your order.", next: "none" })],
      stages: { lead: "Sent an order", qualified: "Order confirmed", proposal: "Asked to pay", customer: "Paid" },
      plan: a => [["lead", 0, `Hi {name}, thanks for your order: ${a.offer}, ${a.price}. Is the address right?`], ["qualified", 1, "Hi {name}, your order is ready. How would you like to pay?"], ["proposal", 2, "Hi {name}, your order is still open. Shall I keep it for you?"], ["customer", 7, "Hi {name}, did everything arrive well? A photo or a short review would make our day."]],
      post: a => ["ORDER", `${a.offer}, ${a.price}.${a.gets.length ? "\n\n" + a.gets.map(x => "- " + x).join("\n") : ""}\n\nComment ORDER and we message you the link.`, "Hi {{username}}, you can order here."] },
    { id: "webinar", name: "Join an event", about: "A webinar, class or workshop with a date", accent: "#1d4ed8", style: "ink", cta: "Save my seat",
      ask: [Q.name, ["offer", "Name of the event", "Reels that sell, live class", { need: "Type the name of the event." }], ["when", "Date and time", "", { type: "datetime-local", need: "Choose the date and the time." }], Q.who, ["gets", "What do they learn? One point per line", "Find a hook in one minute\nFilm with your phone\nCut it in one app", { rows: 3 }], Q.contact],
      pages: a => [
        page("Save your seat", [
          block("hero", { intro: `${dayOf(a.when)}, ${hourOf(a.when)}`, heading: a.offer, body: forWhom(a) + `Save your seat and we send you the link to join ${answerBy(a)}.`, side: "form" }),
          ask(a, "Save your seat", "Save my seat", ""),
          block("countdown", { heading: "We start in", until: a.when, done: "This event has started." }),
          ...(a.gets.length ? [block("features", { heading: "What you learn", items: listOf(a.gets.join("\n")) })] : []),
          block("image", { image: a.pic, alt: `${a.offer}, ${dayOf(a.when)}`, size: "medium" })
        ], { seoDesc: `${a.offer}, ${dayOf(a.when)} at ${hourOf(a.when)}. Save your seat.` }),
        page("Seat saved", [
          block("hero", { heading: "Your seat is saved", body: `We start on ${dayOf(a.when)} at ${hourOf(a.when)}. We send you the link to join ${answerBy(a)} before we start.` }),
          steps3("Before we start", ["Put the date in your calendar"], ["Write down one question", "We answer as many as we can."], ["Have pen and paper ready"]),
          ...chat(a, "Can’t make it after all?", `Hi, I have a question about ${a.offer}.`)
        ], { role: "thanks", seoDesc: "Your seat is saved.", next: "none" })],
      stages: { lead: "Saved a seat", qualified: "Joined the event", proposal: "Has the offer", customer: "Bought" },
      plan: a => [["lead", 0, `Hi {name}, your seat for ${a.offer} is saved. It is on ${dayOf(a.when)} at ${hourOf(a.when)}. What would you like to learn?`], ["qualified", 1, "Hi {name}, thank you for joining. What was the most useful part for you?"], ["proposal", 1, "Hi {name}, here is the offer from the event. Do you have a question about it?"], ["proposal", 3, "Hi {name}, shall I keep a place for you?"], ["customer", 7, "Hi {name}, did everything start well for you?"]],
      post: a => ["SEAT", `${a.offer}\n${dayOf(a.when)}, ${hourOf(a.when)}${a.gets.length ? "\n\nYou learn:\n" + a.gets.map(x => "- " + x).join("\n") : ""}\n\nComment SEAT and we message you the link.`, "Hi {{username}}, save your seat here."] },
    { id: "whatsapp", name: "Write on WhatsApp", about: "They see what you sell and start a chat", accent: "#15803d", style: "soft", cta: "Chat on WhatsApp",
      ask: [Q.name, ["offer", "What do you offer, in one line?", "Fresh cakes for every birthday", { need: "Say what you offer." }], ["gets", "What you sell and the price, one per line", "Chocolate cake: Rs 2,200\nCupcakes, box of 6: Rs 1,400", { rows: 4 }], ["contact", "Your WhatsApp number", "+92 300 1234567", { need: "Type your WhatsApp number.", hint: "With its country code", phone: true }]],
      pages: a => [
        page("Start a chat", [
          block("hero", { heading: a.offer, body: "Choose what you like and write to us. We answer ourselves.", cta: "Chat on WhatsApp", to: "url:https://wa.me/" + a.phone.slice(1), side: "left", image: a.pic, alt: "A chat with an order" }),
          ...(a.gets.length ? [block("pricing", { heading: "What we sell", cta: "Ask for it", to: "url:https://wa.me/" + a.phone.slice(1), items: pricesOf(a.gets.join("\n")).slice(0, 6) })] : []),
          steps3("How to order", ["Write to us", "Say what you want and where you are."], ["We confirm", "The total and the day."], ["You pay and receive it"]),
          ...chat(a, "Ready to order?", "Hi, I would like to order.")
        ], { seoDesc: `${a.offer}. Write to ${a.name} on WhatsApp.`, next: "none" })],
      stages: { lead: "Sent a message", qualified: "Chose a product", proposal: "Has the total price", customer: "Paid" },
      plan: () => [["lead", 1, "Hi {name}, thanks for your message. Which one would you like, and where should we deliver?"], ["qualified", 1, "Hi {name}, shall I prepare your order? I only need your address."], ["proposal", 1, "Hi {name}, your order is ready to go. How would you like to pay?"], ["customer", 5, "Hi {name}, did your order arrive well? Tell me if anything was not right."]],
      post: a => ["ORDER", `${sentence(a.offer)}${a.gets.length ? "\n\n" + a.gets.join("\n") : ""}\n\nComment ORDER and we message you the link.`, "Hi {{username}}, see our prices and write to us here."] },
    { id: "links", name: "Find all your links", about: "One page for the link in your profile", accent: "#171717", style: "", kind: "bio", cta: "",
      ask: [Q.name, ["handle", "Your username (optional)", "@brightstudio"], ["offer", "What you do, in one line", "Short videos for small brands", { need: "Say what you do." }], ["gets", "Your links, one per line", "Book a call: cal.com/yourname\nPortfolio: yourname.com", { rows: 4 }], Q.contact],
      pages: a => [page("Links", [
        block("bio-profile", { heading: a.name, handle: a.handle || "", body: a.offer }),
        block("bio-links", { heading: "Links", body: [...a.gets.map(line => { const m = /^(.*?)[:|]\s*((?:https?:\/\/)?[^\s:]+\.[a-z]{2,}\S*)$/i.exec(line), url = webOf(m ? m[2] : line); return url ? `${m ? m[1].trim() : new URL(url).hostname.replace(/^www\./, "")} | ${url}` : ""; }), a.phone ? `Chat on WhatsApp | https://wa.me/${a.phone.slice(1)}` : a.mail ? `Write to us | mailto:${a.mail}` : ""].filter(Boolean).join("\n") })
      ], { seoDesc: `${a.name}: ${a.offer}` })] }
  ];

  let goalNow = null, goalStep = 0, answers = {}, look = {}, picId = "", picKey = "", drawTimer = 0, goalOpener = null;
  const goalOf = () => GOALS.find(g => g.id === goalNow);
  function facts(goal, example) {
    const a = {};
    goal.ask.forEach(([key, , place]) => { a[key] = String(answers[key] || "").trim() || (example ? place : ""); });
    if (goal.id === "webinar" && !a.when) a.when = new Date(Date.now() + 14 * 864e5).setHours(18, 0, 0, 0);
    a.gets = lines(a.gets);
    a.phone = phoneOf(a.contact);
    a.mail = mailOf(a.contact);
    a.link = webOf(a.place);
    a.when = a.when ? new Date(a.when).toISOString() : "";
    a.dest = window.OmniSites.server() ? "omni" : a.phone ? "https://wa.me/" + a.phone.slice(1) : a.mail ? "mailto:" + a.mail : "";
    a.pic = example ? "" : picId;
    return a;
  }
  function projectOf(goal, a) {
    return { name: goal.kind === "bio" ? a.name + " links" : a.offer, kind: goal.kind || "funnel", domain: "", accent: look.accent || goal.accent, goal: goal.id, versions: [],
      look: { ...window.OmniSites.styleLook(look.style ?? goal.style), brand: a.name, ...(a.phone ? { phone: a.phone } : {}), ...(a.mail ? { email: a.mail } : {}) },
      brief: { offer: a.offer, who: a.who || "", gets: a.gets.join("\n"), contact: a.phone || a.mail, price: a.price || "", when: a.when, place: a.link },
      pages: goal.pages(a).map((pg, i) => i || goal.kind === "bio" ? pg : { ...pg, seoTitle: a.offer + " | " + a.name }) };
  }

  /* A simple drawing for the page, made from the answers: a booklet, a calendar, a price tag, a ticket or a chat.
     The owner can swap it for a photo in the editor. */
  function drawPicture(goal, a) {
    const c = document.createElement("canvas"), W = 1200, H = 900, x = c.getContext("2d");
    c.width = W; c.height = H;
    const ac = look.accent || goal.accent, style = look.style ?? goal.style, dark = style === "ink", [r, g, b] = [1, 3, 5].map(i => parseInt(ac.slice(i, i + 2), 16));
    const mix = (to, part) => `rgb(${[r, g, b].map(v => Math.round(v * part + to * (1 - part))).join(",")})`;
    const paper = dark ? "#1b1b1f" : "#ffffff", ink = dark ? "#f4f4f5" : "#18181b", soft = dark ? "#3a3a42" : mix(255, .22), face = ["paper"].includes(style) ? "Georgia,serif" : '"Segoe UI",system-ui,sans-serif';
    x.fillStyle = dark ? mix(16, .34) : mix(255, .14); x.fillRect(0, 0, W, H);
    const box = (l, t, w, h, rad, fill) => { x.beginPath(); x.roundRect(l, t, w, h, rad); x.fillStyle = fill; x.fill(); };
    const line = (l, t, w, fill = soft, h = 16) => box(l, t, w, h, h / 2, fill);
    const words = (text, l, t, width, size, max = 4, fill = ink, weight = 700) => {
      x.fillStyle = fill; x.textBaseline = "top";
      let rows;
      for (; size > 24; size -= 4) {
        x.font = `${weight} ${size}px ${face}`; rows = [""];
        for (const w of String(text).split(/\s+/)) { const next = (rows.at(-1) + " " + w).trim(); if (x.measureText(next).width <= width || !rows.at(-1)) rows[rows.length - 1] = next; else rows.push(w); }
        if (rows.length <= max && rows.every(row => x.measureText(row).width <= width)) break;
      }
      rows.slice(0, max).forEach((row, i) => x.fillText(row, l, t + i * size * 1.16));
      return t + Math.min(rows.length, max) * size * 1.16;
    };
    const tilt = (deg, draw) => { x.save(); x.translate(W / 2, H / 2); x.rotate(deg * Math.PI / 180); x.translate(-W / 2, -H / 2); draw(); x.restore(); };
    if (goal.id === "leads") {
      tilt(7, () => box(400, 110, 480, 680, 12, mix(dark ? 0 : 255, dark ? .55 : .45)));
      tilt(-4, () => {
        box(350, 110, 480, 680, 12, ac);
        const end = words(a.offer, 400, 180, 380, 72, 5, "#ffffff");
        line(400, Math.max(end + 28, 470), 120, "rgba(255,255,255,.7)", 8);
        words(a.name, 400, 700, 380, 32, 1, "#ffffff", 600);
      });
    } else if (goal.id === "call") {
      box(230, 140, 740, 640, 24, paper);
      const now = new Date(), first = (new Date(now.getFullYear(), now.getMonth() + 1, 1).getDay() + 6) % 7, days = new Date(now.getFullYear(), now.getMonth() + 2, 0).getDate();
      words(new Date(now.getFullYear(), now.getMonth() + 1, 1).toLocaleDateString("en-GB", { month: "long" }), 290, 190, 500, 52, 1);
      x.textAlign = "center";
      for (let d = 1; d <= days; d++) {
        const at = first + d - 1, cx = 335 + (at % 7) * 88, cy = 330 + Math.floor(at / 7) * 78, on = d === 16;
        if (on) { x.beginPath(); x.arc(cx, cy + 16, 36, 0, 7); x.fillStyle = ac; x.fill(); }
        x.fillStyle = on ? "#ffffff" : at % 7 > 4 ? soft : ink; x.font = `${on ? 700 : 500} 30px ${face}`; x.textBaseline = "top"; x.fillText(String(d), cx, cy);
      }
      x.textAlign = "start";
    } else if (goal.id === "sell") {
      tilt(-8, () => {
        x.beginPath(); x.moveTo(390, 200); x.lineTo(930, 200); x.arcTo(960, 200, 960, 230, 30); x.lineTo(960, 670); x.arcTo(960, 700, 930, 700, 30); x.lineTo(390, 700); x.lineTo(220, 450); x.closePath(); x.fillStyle = ac; x.fill();
        x.beginPath(); x.arc(350, 450, 34, 0, 7); x.fillStyle = dark ? mix(16, .34) : mix(255, .14); x.fill();
        words(a.price, 440, 330, 470, 120, a.price.length > 12 ? 2 : 1, "#ffffff", 800);
        words(a.offer, 440, 560, 470, 44, 2, "#ffffff", 500);
      });
    } else if (goal.id === "webinar") {
      const d = new Date(a.when);
      box(170, 250, 860, 400, 28, paper);
      box(170, 250, 290, 400, [28, 0, 0, 28], ac);
      x.textAlign = "center";
      words(d.toLocaleDateString("en-GB", { month: "short" }), 315, 310, 250, 52, 1, "#ffffff", 600);
      words(String(d.getDate()), 315, 365, 250, 170, 1, "#ffffff", 800);
      words(hourOf(a.when), 315, 565, 250, 40, 1, "#ffffff", 600);
      x.textAlign = "start";
      words(a.offer, 520, 320, 450, 62, 4);
      for (const y of [250, 650]) { x.beginPath(); x.arc(460, y, 26, 0, 7); x.fillStyle = dark ? mix(16, .34) : mix(255, .14); x.fill(); }
      line(520, 580, 190);
    } else {
      const first = pricesOf(a.gets.join("\n"))[0];
      const bubble = (text, l, t, w, own) => { box(l, t, w, 150, 34, own ? ac : paper); x.font = `500 38px ${face}`; words(text, l + 40, t + (x.measureText(text).width > w - 80 ? 32 : 54), w - 80, 38, 2, own ? "#ffffff" : ink, 500); };
      bubble(first ? `Hi, one ${lower(first.title)}, please` : "Hi, I would like to order", 430, 130, 600, true);
      bubble(first?.price ? `With pleasure. That is ${first.price}.` : "With pleasure. Where do you live?", 170, 330, 620, false);
      bubble("Perfect, see you on Friday", 430, 530, 600, true);
      line(170, 740, 180); line(370, 740, 90);
    }
    return new Promise(done => c.toBlob(done, "image/png"));
  }
  async function makePicture(goal) {
    if (goal.kind === "bio") { picId = ""; return; }
    const a = facts(goal), key = JSON.stringify([goal.id, a.offer, a.price, a.when, a.gets, a.name, look]);
    if (key === picKey && picId) return;
    const blob = await drawPicture(goal, a).catch(() => null), old = picId;
    if (!blob) return;
    try { picId = await window.OmniSites.savePicture(blob, "Drawing for " + a.offer.slice(0, 60) + ".png", 1200, 900); picKey = key; } catch { picId = ""; return; }
    if (old) window.OmniSites.dropPicture(old);
  }

  const dialogOf = () => $("ft-dialog");
  function answerField([key, label, place, more = {}]) {
    const id = "ft-" + key, value = answers[key] || "", hint = more.hint ? ` aria-describedby="${id}-hint ${id}-error"` : ` aria-describedby="${id}-error"`;
    const common = `id="${id}" data-ft-answer="${key}"${hint}${more.need ? " required" : ""}`;
    return `<div class="ff-field"><label class="flabel" for="${id}">${escH(label)}</label>${more.rows ? `<textarea ${common} rows="${more.rows}" maxlength="900" placeholder="${escH(place)}">${escH(value)}</textarea>`
      : `<input ${common} ${more.type === "datetime-local" ? 'type="datetime-local"' : `type="text" maxlength="200"${key === "contact" ? ' inputmode="email" autocapitalize="off" spellcheck="false"' : ""}${more.type === "url" ? ' inputmode="url" autocapitalize="off" spellcheck="false"' : ""}`} placeholder="${escH(place)}" value="${escH(value)}">`}
      ${more.hint ? `<p class="hintline" id="${id}-hint">${escH(more.hint)}</p>` : ""}<p class="ff-error" id="${id}-error"></p></div>`;
  }
  const LOOKS = [["", "Simple"], ["studio", "Studio"], ["ink", "Night"], ["paper", "Letter"], ["bold", "Poster"], ["soft", "Soft"]];
  const COLOURS = [["#6d28d9", "Violet"], ["#1d4ed8", "Blue"], ["#0f766e", "Teal"], ["#15803d", "Green"], ["#c2410c", "Orange"], ["#be123c", "Red"], ["#171717", "Black"]];
  function preview(box, style) {
    const goal = goalOf();
    if (!box || !goal) return;
    const raw = projectOf(goal, facts(goal, goalStep < 2));
    window.OmniSites.drawDraft(box, raw, "goal-" + goal.id + (style ?? ""), style);
  }

  function paintGoals(focus = true) {
    const d = dialogOf(), goal = goalOf(), body = d.querySelector(".ff-dialog-body"), back = $("ft-back"), next = $("ft-next");
    $("ft-title").textContent = goalStep === 0 ? "What should people do?" : goalStep === 1 ? goal.name : "Choose a look";
    d.dataset.step = goalStep;
    back.hidden = goalStep === 0;
    next.hidden = goalStep === 0;
    next.textContent = goalStep === 2 ? "Make my pages" : "Next";
    if (goalStep === 0) {
      body.innerHTML = `<ul class="ft-goals">${GOALS.map(g => `<li><button type="button" data-ft-goal="${g.id}"><span class="site-kind-pic" data-ft-pic="${g.id}"></span><span><b>${escH(g.name)}</b><span>${escH(g.about)}</span></span></button></li>`).join("")}</ul>
        <details class="ff-fold" id="ft-texts"><summary>Text templates to fill in</summary><ul class="v-rows">${TEMPLATES.map(t => `<li class="v-row"><div class="v-row-main"><span class="v-title">${escH(t.name)}</span><span class="v-meta">${escH(t.about)}</span></div><button type="button" class="ghost v-quiet" data-ft-use="${t.id}" aria-label="Use ${escH(t.name)}">Use</button></li>`).join("")}</ul></details>`;
      const was = [goalNow, goalStep, look, answers];
      for (const g of GOALS) { goalNow = g.id; look = {}; answers = {}; preview(body.querySelector(`[data-ft-pic="${g.id}"]`)); }
      [goalNow, goalStep, look, answers] = was;
    } else if (goalStep === 1) {
      body.innerHTML = `<div class="ft-two"><form id="ft-form" novalidate>${goal.ask.map(answerField).join("")}<button type="submit" hidden></button></form><div class="ft-show"><div class="ft-shot" id="ft-shot"></div></div></div>`;
      preview($("ft-shot"));
    } else {
      body.innerHTML = `<div class="ft-colours" role="group" aria-label="Main colour">${COLOURS.map(([hex, name]) => `<button type="button" class="ft-dot" data-ft-colour="${hex}" aria-label="${name}" title="${name}" aria-pressed="${(look.accent || goal.accent) === hex}"></button>`).join("")}</div>
        <ul class="ft-looks">${LOOKS.map(([key, name]) => `<li><button type="button" data-ft-look="${key}" aria-pressed="${(look.style ?? goal.style) === key}"><span class="ft-shot" data-ft-shot="${key}"></span><span>${name}</span></button></li>`).join("")}</ul>`;
      body.querySelectorAll("[data-ft-colour]").forEach(x => x.style.setProperty("--dot", x.dataset.ftColour));
      LOOKS.forEach(([key]) => preview(body.querySelector(`[data-ft-shot="${key}"]`), key));
    }
    body.scrollTop = 0;
    if (focus) (goalStep === 1 ? body.querySelector("input,textarea") : $("ft-title")).focus({ preventScroll: true });
  }

  function checkAnswers() {
    const goal = goalOf();
    let first = null;
    for (const [key, , , more = {}] of goal.ask) {
      const el = $("ft-" + key), value = String(answers[key] || "").trim();
      let say = more.need && !value ? more.need : "";
      if (!say && key === "contact" && value && !phoneOf(value) && (more.phone || !mailOf(value))) say = /^0\d/.test(value.replace(/\D/g, "")) ? "Add the country code, for example +92 300 1234567." : more.phone ? "Type the number with its country code, for example +92 300 1234567." : "Type a number with its country code, or an email address.";
      if (!say && key === "when" && value && +new Date(value) < Date.now()) say = "This date has passed. Choose a later one.";
      if (!say && key === "place" && value && !webOf(value)) say = "Paste the full link, for example https://cal.com/yourname.";
      $("ft-" + key + "-error").textContent = say;
      el.toggleAttribute("aria-invalid", Boolean(say));
      if (say) { el.setAttribute("aria-invalid", "true"); first ||= el; }
    }
    first?.focus();
    return !first;
  }

  let making = false;
  async function goNext() {
    const goal = goalOf();
    if (!goal || making) return;
    if (goalStep === 1 && !checkAnswers()) return;
    making = true; $("ft-next").disabled = true;
    try {
      await makePicture(goal);
      if (!dialogOf().open) return;
      if (goalStep === 1) { goalStep = 2; paintGoals(); return; }
      if (makeProject(goal)) { picId = ""; picKey = ""; goalNow = null; goalStep = 0; look = {}; answers = { name: answers.name, contact: answers.contact }; goalOpener = null; dialogOf().close(); }
    } finally { making = false; $("ft-next").disabled = false; }
  }

  function makeProject(goal) {
    const sites = window.OmniSites, a = facts(goal), list = roomFor();
    if (!list) return false;
    const proj = projectOf(goal, a), names = new Set(list.map(p => p.name.trim().toLowerCase())), first = proj.name;
    for (let n = 2; names.has(proj.name.toLowerCase()); n++) proj.name = first + " " + n;
    if (goal.pages(a).some(pg => pg.blocks.some(b => b.type === "form"))) proj.pages.push(sites.privacyPage(proj));
    const saved = sites.addProject(proj, { view: goal.kind === "bio" ? "edit" : "flow", fresh: true, keep: p => list.some(x => x.id === p.id) });
    if (!saved) return false;
    if (goal.plan) {
      const [words, text, message] = goal.post(a);
      startPlan(saved.id, goal.plan(a), goal.stages, { platform: "Instagram", words, text, message });
    }
    sites.openProject(saved.id, goal.kind === "bio" ? "edit" : "flow");
    toast(goal.kind === "bio" ? "Your page is ready. Check the links, then publish it." : `${saved.pages.length === 1 ? "Your page is" : "Your pages are"} ready. Read ${saved.pages.length === 1 ? "it" : "them"} once, then publish.`);
    setTimeout(() => $(goal.kind === "bio" ? "site-tab-edit" : "site-tab-flow")?.focus({ preventScroll: true }));
    return true;
  }

  function open() {
    let d = dialogOf();
    if (!d) {
      document.body.insertAdjacentHTML("beforeend", `<dialog class="ff-dialog ft-dialog" id="ft-dialog" aria-labelledby="ft-title">
        <div class="ff-dialog-head"><h2 id="ft-title" tabindex="-1"></h2><button type="button" class="ghost v-quiet" id="ft-close">Close</button></div>
        <div class="ff-dialog-body"></div><div class="row ff-dialog-acts"><button type="button" class="ghost v-quiet" id="ft-back">Back</button><button type="button" class="btn" id="ft-next">Next</button></div></dialog>`);
      d = dialogOf();
      $("ft-close").addEventListener("click", () => d.close());
      $("ft-back").addEventListener("click", () => { goalStep = Math.max(0, goalStep - 1); paintGoals(); });
      $("ft-next").addEventListener("click", goNext);
      d.addEventListener("click", e => {
        if (e.target === d) return d.close();
        const goal = e.target.closest("[data-ft-goal]"), style = e.target.closest("[data-ft-look]"), colour = e.target.closest("[data-ft-colour]");
        if (goal) { if (goalNow !== goal.dataset.ftGoal) { look = {}; if (goalNow) answers = { name: answers.name, contact: answers.contact, who: answers.who }; } goalNow = goal.dataset.ftGoal; goalStep = 1; paintGoals(); }
        if (style || colour) {
          if (style) look.style = style.dataset.ftLook; else look.accent = colour.dataset.ftColour;
          (style ? d.querySelectorAll("[data-ft-look]") : d.querySelectorAll("[data-ft-colour]")).forEach(x => x.setAttribute("aria-pressed", String(x === (style || colour))));
          if (colour) makePicture(goalOf()).then(() => { if (goalStep === 2) LOOKS.forEach(([key]) => preview(d.querySelector(`[data-ft-shot="${key}"]`), key)); });
        }
      });
      d.addEventListener("input", e => {
        const key = e.target.dataset?.ftAnswer;
        if (!key) return;
        answers[key] = e.target.value;
        if (e.target.getAttribute("aria-invalid")) { e.target.removeAttribute("aria-invalid"); $("ft-" + key + "-error").textContent = ""; }
        clearTimeout(drawTimer);
        drawTimer = setTimeout(() => goalStep === 1 && preview($("ft-shot")), 350);
      });
      d.addEventListener("submit", e => { e.preventDefault(); goNext(); });
      d.addEventListener("close", () => {
        clearTimeout(drawTimer);
        if (picId) { window.OmniSites.dropPicture(picId); picId = ""; picKey = ""; }
        goalOpener?.focus?.({ preventScroll: true });
      });
    }
    goalOpener = document.activeElement?.closest?.("details:not([open])") ? null : document.activeElement;
    if (!answers.contact) { const saved = /wa\.me\/(\d+)/.exec(window.OmniWhatsAppHub?.link?.() || ""); if (saved) answers.contact = "+" + saved[1]; }
    if (goalStep === 2) goalStep = 1;
    if (!d.open) d.showModal();
    paintGoals();
  }

  // Shown in the Flow tab while only the example is there.
  const offer = () => `<section class="ff-next" aria-label="Your own funnel"><div><b>What do you want from visitors?</b><p>Answer a few questions and get finished pages.</p></div><button type="button" class="btn" data-ft-open>Choose a goal</button></section>`;

  document.addEventListener("click", e => {
    const b = e.target instanceof Element && e.target.closest("[data-ft-use],[data-ft-open]");
    if (!b) return;
    if (b.hasAttribute("data-ft-open")) {
      const menu = $("site-new-project");
      if (menu) menu.open = false;
      return open();
    }
    goalOpener = null;
    $("ft-dialog")?.close();
    create(b.dataset.ftUse);
  });

  function mountMenu() {
    const box = document.querySelector("#site-new-project .site-project-choices");
    if (!box || $("site-new-ready")) return;
    box.insertAdjacentHTML("afterbegin", `<div><button type="button" class="plain" id="site-new-ready" data-ft-open>Start from a goal</button>
      <p class="hintline">A few questions, then finished pages.</p></div>`);
  }

  window.OmniFunnelTemplates = { list: () => TEMPLATES.map(({ id, name, about }) => ({ id, name, about })), create, open, offer, mountMenu };
})();
