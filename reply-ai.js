/* Reply with AI: writes a suggested answer to the customer's last message, for WhatsApp, Messages and Comments.
   It only fills the reply box. A person reads it, edits it and sends it.
   Order: stop and hand-off words first, then the AI model set up on this computer, then the
   team's own saved replies and keyword reply, then a short safe question. It never makes up a
   price, a date or a promise. */
(() => {
  "use strict";
  const clean = v => String(v ?? "").replace(/\s+/g, " ").trim();
  const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const says = (text, words) => new RegExp("(?:^|[^a-z0-9])(?:" + words + ")(?:$|[^a-z0-9])", "i").test(text);

  // English and Roman Urdu wording customers use. Every answer asks or confirms, none of them promises.
  const INTENTS = [
    { id: "price", saved: /pric|rate|package|cost|quote/i,
      words: "price|prices|pricing|cost|costs|rate|rates|charges?|package|packages|budget|quote|how much|kitne|kitna|kitni|qeemat|paise",
      reply: "Thanks for asking about the price. It depends on how much work you need. How many videos or posts do you want, and by when? I'll send you an exact quote." },
    { id: "call", words: "call|meeting|book|booking|appointment|schedule|zoom|milna|baat karni",
      reply: "Yes, happy to talk. Which day and time works for you?" },
    { id: "time", words: "turnaround|how long|deadline|when can|deliver|delivery|by (?:mon|tues|wednes|thurs|fri|satur|sun)day|kab tak|kab|kitne din|jaldi",
      reply: "Thanks for checking. Tell me exactly what you need and your deadline, and I'll confirm if we can finish it by then." },
    { id: "work", words: "do you (?:edit|make|do|offer)|can you (?:edit|make|do|create|send|change)|need|want|chahiye|karte (?:ho|hain)|bana (?:do|den|sakte)",
      reply: "Thanks for your message. Could you share a few details or an example of what you want, and your deadline? Then I can tell you the next step." },
    { id: "thanks", words: "thanks|thank you|thankyou|shukriya|perfect|approved|looks great|great work",
      reply: "Glad to hear that. Message me here any time you need something else." },
    { id: "hello", words: "hi|hello|hey|salam|salaam|assalamualaikum|assalam",
      reply: "Thanks for your message. How can I help you today?" }
  ];
  // A comment is answered in public, so these are one short line and move the details to a message.
  const PUBLIC = {
    price: "Thanks for asking. Please send us a message with what you need and we will share an exact quote.",
    call: "Happy to talk. Please send us a message with a day that works for you.",
    time: "Good question. It depends on the work, so please send us a message with your deadline.",
    work: "Thanks for asking. Please send us a message with what you need and we will take it from there.",
    thanks: "Thank you, glad it helped.",
    hello: "Hello, thanks for stopping by."
  };
  const PRAISE = "love|loved|amazing|awesome|great|beautiful|clean|nice|congratulations|congrats|well done|zabardast|kamaal|mashallah|🔥|❤️|😍|👏";
  const PUBLIC_MAX = 200;
  function shorten(text) {
    const t = clean(text);
    if (t.length <= PUBLIC_MAX) return t;
    const end = t.slice(0, PUBLIC_MAX).match(/^.*[.!?](?=\s|$)/);
    return end ? end[0] : t.slice(0, t.lastIndexOf(" ", PUBLIC_MAX - 1)) + "…";
  }

  // These saved replies confirm or report something, so they must not answer a question on their own.
  const STATUS_REPLY = /confirm|follow|update|status|reminder/i;

  function greet(name, text) {
    const first = clean(name).split(" ")[0];
    if (!/^[\p{L}][\p{L}'’-]{1,24}$/u.test(first) || /^(whatsapp|customer|unknown|user|guest)$/i.test(first)) return text;
    if (/^(hi|hello|hey|salam|assalam)\b/i.test(text)) return text;
    return "Hi " + first + ", " + (/^(I|I'll|I'm)\b/.test(text) ? text : text.charAt(0).toLowerCase() + text.slice(1));
  }

  /* The customer's messages since our last answer, oldest first. */
  function waiting(messages) {
    const list = (Array.isArray(messages) ? messages : []).filter(m => m && clean(m.body));
    let i = list.length;
    while (i > 0 && list[i - 1].direction === "inbound") i--;
    return { text: list.slice(i).map(m => clean(m.body)).join(" ").slice(0, 2000), answered: list.length > 0 && i === list.length };
  }

  const answerFrom = a => "your saved answer for “" + clean(a.word) + "”";
  const tooLong = a => clean(a?.text).length > PUBLIC_MAX;

  function fromPublicRules(text, { name, savedReplies, own, answer }) {
    if (clean(own?.text)) return { text: String(own.text).trim(), from: own.from || "your own reply" };
    if (clean(answer?.text) && !tooLong(answer)) return { text: String(answer.text).trim(), from: answerFrom(answer) };
    const saved = (Array.isArray(savedReplies) ? savedReplies : [])
      .filter(r => r && clean(r.body) && clean(r.body).length <= PUBLIC_MAX && !STATUS_REPLY.test(r.title || ""))
      .find(r => clean(r.title).split(/[^\p{L}\p{N}]+/u).some(w => w.length > 3 && says(text, escRe(w))));
    if (saved) return { text: saved.body.trim(), from: "your saved reply “" + clean(saved.title) + "”" };
    const intent = INTENTS.find(i => says(text, i.words));
    if (intent) return { text: greet(name, PUBLIC[intent.id]), from: "" };
    if (/\?/.test(text)) return { text: greet(name, "Good question. Please send us a message and we will go through it with you."), from: "" };
    return { text: greet(name, says(text, PRAISE) ? "Thank you, glad you like it." : "Thank you for your comment."), from: "" };
  }

  function fromRules(text, { name, savedReplies, keywordRule, answer }) {
    const saved = (Array.isArray(savedReplies) ? savedReplies : []).filter(r => r && clean(r.body) && !STATUS_REPLY.test(r.title || ""));
    const keywords = clean(keywordRule?.keyword).split(",").map(clean).filter(Boolean);
    if (clean(keywordRule?.reply) && !keywordRule.paused && keywords.some(k => says(text, escRe(k))))
      return { text: greet(name, String(keywordRule.reply).trim()), from: "your keyword reply" };
    if (clean(answer?.text)) return { text: greet(name, String(answer.text).trim()), from: answerFrom(answer) };
    const byTitle = saved.find(r => clean(r.title).split(/[^\p{L}\p{N}]+/u).some(w => w.length > 3 && says(text, escRe(w))));
    if (byTitle) return { text: greet(name, byTitle.body.trim()), from: "your saved reply “" + clean(byTitle.title) + "”" };
    const intent = INTENTS.find(i => says(text, i.words));
    const own = intent?.saved && saved.find(r => intent.saved.test(r.title || ""));
    if (own) return { text: greet(name, own.body.trim()), from: "your saved reply “" + clean(own.title) + "”" };
    return { text: greet(name, intent ? intent.reply : "Thanks for your message. Could you tell me a little more about what you need, and by when? Then I can give you an exact answer."), from: "" };
  }

  /* isPublic: a short answer under a comment. own: { text, from }, the owner's own words for exactly this case.
     answer: { word, text }, the Reply answer from Ads & Campaigns that fits this message (campaigns-ai.js adds it). */
  async function suggest({ messages, name = "", savedReplies = [], keywordRule = null, channel = "WhatsApp", isPublic = false, own = null, answer = null } = {}) {
    const { text, answered } = waiting(messages);
    if (answered) return { text: greet(name, "Just checking in. Do you have any questions I can help with?"), source: "rules",
      note: "You answered last, so this is a short follow-up. Check it before you save." };
    if (!text) return { text: "", source: "none", note: "There is no customer message to answer yet." };

    const engine = window.OmniCampaigns;
    const gate = engine?.checkSafetyGate?.(text);
    if (gate?.outcome === "blocked_optout") return { text: "", source: "blocked",
      note: "This " + (isPublic ? "person" : "customer") + " asked to stop, so no reply was written." };
    if (gate?.outcome === "escalated") return { text: greet(name, isPublic ? "Thanks for telling us. Please send us a message so we can look into it." : "Thanks for telling us. I'm looking into this now and will get back to you shortly."), source: "handoff",
      note: "This message needs a person: “" + gate.keyword + "”. Read it carefully before you answer." };

    const rules = isPublic ? fromPublicRules(text, { name, savedReplies, own, answer }) : fromRules(text, { name, savedReplies, keywordRule, answer });
    const skipped = isPublic && !rules.from && tooLong(answer) ? " Your answer for “" + clean(answer.word) + "” is over " + PUBLIC_MAX + " characters, too long for a public comment." : "";
    if (engine?.requestProviderDraft && engine.usesLocalModel?.()) {
      const draft = await engine.requestProviderDraft({ incoming: text, channel, baseReply: rules.text, reviewed: true,
        ...(isPublic ? { contextNote: "This is a public comment under a post. Answer in one short sentence of at most 25 words. Move prices and private details to a direct message." } : {}) });
      if (draft.ok && clean(draft.reply)) return { text: isPublic ? shorten(draft.reply) : draft.reply, source: "ai", note: "Written by " + draft.providerLabel + ". Check it before you save." };
      return { ...rules, source: "rules", note: draft.reason + " Check it before you save." };
    }
    return { text: rules.text, source: "rules", note: (rules.from ? "Written from " + rules.from + "." : "Suggested reply.") + skipped + " No AI model is connected yet, so check it before you save." };
  }

  window.OmniReplyAI = { suggest };
})();
