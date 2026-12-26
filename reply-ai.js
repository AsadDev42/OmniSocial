/* Reply with AI: writes a suggested answer to the customer's last message, for WhatsApp, Messages and Comments.
   It only fills the reply box. A person reads it, edits it and sends it.
   Order: stop and hand-off words first, then the AI model set up on this computer, then the
   team's own saved replies and keyword reply, then a short answer that uses what the message says and
   asks only for what is missing, in the words and tone of the brand. It never makes up a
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
  /* What the message already says, so a reply never asks for it again. */
  const THINGS = "videos?|reels?|shorts?|posts?|photos?|pictures?|stories|carousels?|logos?|banners?|thumbnails?|websites?|landing pages?|podcasts?|ads?|campaigns?|captions?|designs?|flyers?|menus?|brochures?|edits?";
  const NUMBER = "\\d{1,4}|one|two|three|four|five|six|seven|eight|nine|ten|twelve|twenty|an?|teen|char|paanch|das";
  const DAYS = "today|tonight|tomorrow|(?:this|next) (?:week|month|weekend)|(?:next |this )?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)|\\d{1,2}(?:st|nd|rd|th)?(?: of)? (?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* \\d{1,2}(?:st|nd|rd|th)?|aaj|kal";
  function facts(text) {
    const one = re => clean(new RegExp("(?:^|[^a-z0-9])(" + re + ")(?=$|[^a-z0-9])", "i").exec(text)?.[1] || "");
    const many = one("(?:" + NUMBER + ")(?: [a-z]{3,12})? (?:" + THINGS + ")"), day = one(DAYS);
    return { many: many.toLowerCase(), what: (many || one(THINGS)).toLowerCase(), day: /^(aaj|kal|to|this|next)/i.test(day) ? day.toLowerCase() : day,
      clock: one("\\d{1,2}(?::\\d{2})? ?(?:am|pm)|\\d{1,2}:\\d{2}") };
  }
  const FORMAL = /formal|professional|polite|respectful/i, SHORT = /short|brief|concise|to the point/i;
  const brandNow = () => { try { return typeof appPrefs === "function" && appPrefs().ai?.brand === false ? {} : window.OmniBrand?.get?.() || {}; } catch { return {}; } };
  const wordsOf = v => clean(v).split(/[,;\n]+/).map(clean).filter(w => w.length > 1);
  /* The first wording without a word the brand avoids; one that has a word the brand likes comes before the others. */
  function inVoice(options, b = brandNow()) {
    const no = wordsOf(b.avoid), yes = wordsOf(b.use), has = (t, list) => list.some(w => says(t, escRe(w)));
    const ok = options.filter(t => !has(t, no)), list = ok.length ? ok : options, best = list.find(t => has(t, yes)) || list[0];
    return FORMAL.test(b.tone || "") ? best.replace(/^Thanks for/, "Thank you for").replace(/\bI'll\b/g, "I will").replace(/\bI'm\b/g, "I am") : best;
  }
  /* A private answer that repeats what they said and asks only for what is missing. It never gives a price, a date or a promise. */
  function answerTo(id, text) {
    const f = facts(text), b = brandNow(), brief = SHORT.test(b.tone || ""), so = (f.many || f.day) && [f.many || f.what, f.day && (/^(this|next|to|aaj|kal)/i.test(f.day) ? f.day : "for " + f.day)].filter(Boolean).join(" ") || "";
    const many = f.many, need = [!many && (f.what ? "how many " + f.what.replace(/([^s])$/, "$1s") + " you need" : "what you need and how many"), !f.day && "when you need " + (f.what && !/^an? /.test(f.many) ? "them" : "it")].filter(Boolean);
    const ask = need.length ? "Could you tell me " + need.join(", and ") + "?" : "", noted = !id && !many ? "" : f.what && so ? "I have noted " + so + "." : f.day ? "I have noted the day, " + f.day + "." : "";
    const say = (...parts) => parts.filter(Boolean).join(" ");
    if (id === "price") return inVoice([say(!brief && "Thanks for asking about the price.", noted, ask, ask ? "Then I can work out an exact quote." : "I'll check the details and come back to you with an exact quote."),
      say(!brief && "Thanks for your question about the cost.", noted, ask, ask ? "Then I can work out an exact quote." : "I'll check the details and come back to you with an exact quote.")], b);
    if (id === "call") return inVoice(f.day && f.clock ? [say("Yes, happy to talk.", "I'll check " + f.day + " at " + f.clock + " and confirm it here."), say("Yes, let's talk.", "I'll check " + f.day + " at " + f.clock + " and confirm it here.")]
      : f.day || f.clock ? [say("Yes, happy to talk.", f.day ? "What time suits you " + (/^(this|next|to|aaj|kal)/i.test(f.day) ? "" : "on ") + f.day + "?" : "Which day suits you at " + f.clock + "?")] : ["Yes, happy to talk. Which day and time works for you?", "Yes, let's talk. Which day and time suits you?"], b);
    if (id === "time") return inVoice([say(!brief && "Thanks for checking.", noted, f.what && f.day ? "I'll check the schedule and confirm here if it can be ready by then." : "Could you tell me " + [!f.what && "exactly what you need", !f.day && "your deadline"].filter(Boolean).join(" and ") + "? Then I can confirm if it can be ready by then.")], b);
    if (id === "work") return inVoice([say(!brief && "Thanks for your message.", noted, ask || "Do you have an example of what you like? Then I can tell you the next step.", ask && "An example of what you like helps too.")], b);
    const plain = INTENTS.find(i => i.id === id)?.reply;
    if (id === "hello" && clean(b.name)) return inVoice(["Thanks for your message to " + clean(b.name) + ". How can I help you today?", plain], b);
    if (plain) return inVoice([plain], b);
    return inVoice([say(!brief && "Thanks for your message.", noted, "Could you tell me a little more about it? Then I can give you an exact answer.")], b);
  }
  /* "Thanks, please send the other one too" asks for something, so it does not get the closing words. */
  const ASKS = "please|plz|pls|send|share|change|add|can you|could you|will you";
  const intentOf = text => INTENTS.find(i => says(text, i.words) && !(i.id === "thanks" && (/\?/.test(text) || says(text, ASKS))));
  /* A saved reply whose own words are in the message: two real words at least, the best one first. */
  const COMMON = new Set("about,also,been,could,from,have,hello,here,just,like,more,much,need,please,some,tell,thank,thanks,that,them,then,there,they,this,want,what,when,which,will,with,would,your,message,know,name".split(","));
  const bigWords = t => new Set(clean(t).toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 3 && !COMMON.has(w)).map(w => w.replace(/s$/, "")));
  function closest(saved, text) {
    const mine = bigWords(text);
    return saved.map(r => ({ r, n: [...bigWords((r.title || "") + " " + r.body)].filter(w => mine.has(w)).length })).filter(x => x.n > 1).sort((a, b) => b.n - a.n)[0]?.r;
  }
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
      .find(r => clean(r.title).split(/[^\p{L}\p{N}]+/u).some(w => w.length > 3 && says(text, escRe(w))))
      || closest((Array.isArray(savedReplies) ? savedReplies : []).filter(r => r && clean(r.body) && clean(r.body).length <= PUBLIC_MAX && !STATUS_REPLY.test(r.title || "")), text);
    if (saved) return { text: saved.body.trim(), from: "your saved reply “" + clean(saved.title) + "”" };
    const intent = intentOf(text);
    if (intent) return { text: greet(name, inVoice([PUBLIC[intent.id]])), from: "" };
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
    const intent = intentOf(text);
    const own = intent?.saved && saved.find(r => intent.saved.test(r.title || ""));
    if (own) return { text: greet(name, own.body.trim()), from: "your saved reply “" + clean(own.title) + "”" };
    const near = closest(saved, text);
    if (near) return { text: greet(name, near.body.trim()), from: "your saved reply “" + clean(near.title) + "”" };
    return { text: greet(name, answerTo(intent?.id, text)), from: "" };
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
