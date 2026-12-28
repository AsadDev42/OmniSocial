// Phase 2+: Unified Contacts CRM — merges leads from Sites/Funnels, Outreach,
// Manual Inbox, WhatsApp Inbox, Campaigns, and CSV imports with Kanban Opportunities
// Pipeline, deal values, UTM/campaign attribution, activity timeline, and DNC opt-out.
(() => {
  "use strict";
  const KEY = "sm-contacts";
  const MAX_CONTACTS = 2000;
  const MAX_CSV_BYTES = 5 * 1024 * 1024;
  const STAGES = (typeof nameStages === "function" ? nameStages : list => list)([ // own names from Settings, Contacts
    { id: "lead", label: "Lead", colLabel: "Lead", cls: "accent" },
    { id: "qualified", label: "Qualified", colLabel: "Qualified", cls: "warn" },
    { id: "proposal", label: "Proposal", colLabel: "Proposal", cls: "accent" },
    { id: "customer", label: "Customer", colLabel: "Customer", cls: "ok" },
    { id: "lost", label: "Lost", colLabel: "Lost", cls: "" },
    { id: "opted_out", label: "Opted out", colLabel: "Opted out", cls: "danger" }
  ]);
  const STAGE_ALIASES = {
    lead: "lead",
    newlead: "lead",
    new: "lead",
    prospect: "lead",
    qualified: "qualified",
    sql: "qualified",
    mql: "qualified",
    proposal: "proposal",
    negotiation: "proposal",
    quote: "proposal",
    customer: "customer",
    won: "customer",
    closedwon: "customer",
    client: "customer",
    lost: "lost",
    closedlost: "lost",
    deallost: "lost",
    optedout: "opted_out",
    optout: "opted_out",
    dnc: "opted_out",
    donotcontact: "opted_out",
    unsubscribed: "opted_out"
  };
  const CSV_HEADERS = [
    "name",
    "email",
    "phone",
    "handle",
    "channel",
    "stage",
    "deal_value",
    "utm_source",
    "utm_campaign",
    "funnel_name",
    "source",
    "opted_out",
    "tags",
    "owner",
    "created_at",
    "updated_at",
    "person",
    "website",
    "profile_link",
    "next_follow_up",
    "follow_up_note",
    "all_sources",
    "notes",
    "currency",
    "lost_reason"
  ];
  const CSV_HEADER_MAP = {
    name: "name",
    fullname: "name",
    contactname: "name",
    contact: "contact",
    emailorwhatsapp: "contact",
    leadname: "name",
    lead: "name",
    firstname: "firstName",
    fname: "firstName",
    givenname: "firstName",
    lastname: "lastName",
    lname: "lastName",
    surname: "lastName",
    familyname: "lastName",
    email: "email",
    emailaddress: "email",
    mail: "email",
    replyto: "email",
    phone: "phone",
    whatsapp: "phone",
    phonenumber: "phone",
    mobile: "phone",
    tel: "phone",
    telephone: "phone",
    handle: "handle",
    socialhandle: "handle",
    username: "handle",
    instagram: "handle",
    ig: "handle",
    ighandle: "handle",
    channel: "channel",
    platform: "channel",
    primarychannel: "channel",
    stage: "stage",
    pipelinestage: "stage",
    dealstage: "stage",
    status: "stage",
    dealvalue: "dealValue",
    deal: "dealValue",
    value: "dealValue",
    amount: "dealValue",
    revenue: "dealValue",
    dealusd: "dealValue",
    valueusd: "dealValue",
    budget: "dealValue",
    utmsource: "utmSource",
    utmsrc: "utmSource",
    utmcampaign: "utmCampaign",
    campaign: "utmCampaign",
    campaignname: "utmCampaign",
    funnelname: "funnelName",
    funnel: "funnelName",
    site: "funnelName",
    sitename: "funnelName",
    landingpage: "funnelName",
    sourceproject: "funnelName",
    sourcepage: "sourcePage",
    variant: "variant",
    source: "source",
    leadsource: "source",
    optedout: "optedOut",
    dnc: "optedOut",
    donotcontact: "optedOut",
    unsubscribed: "optedOut",
    tags: "tags",
    tag: "tags",
    labels: "tags",
    label: "tags",
    owner: "owner",
    assignee: "owner",
    note: "note",
    notes: "note",
    person: "person",
    contactperson: "person",
    company: "person",
    companyname: "person",
    businessname: "person",
    organization: "person",
    organisation: "person",
    insta: "handle",
    instagramhandle: "handle",
    cell: "phone",
    cellphone: "phone",
    mobilenumber: "phone",
    leadstage: "stage",
    description: "note",
    comments: "note",
    info: "note",
    website: "website",
    web: "website",
    url: "website",
    profilelink: "profileUrl",
    profileurl: "profileUrl",
    nextfollowup: "followUpAt",
    followupdate: "followUpAt",
    followupat: "followUpAt",
    followupnote: "followUpNote",
    allsources: "sources",
    currency: "currency",
    dealcurrency: "currency",
    lostreason: "lostReason",
    closedlostreason: "lostReason",
    // Google and Outlook name the columns of a contacts export like this.
    phone1value: "phone",
    phone2value: "phone2",
    phone3value: "phone2",
    email1value: "email",
    email2value: "email2",
    email2address: "email2",
    organizationname: "person",
    organization1name: "person",
    mobilephone: "phone",
    businessphone: "phone2",
    homephone: "phone2",
    otherphone: "phone2",
    website1value: "website",
    webpage: "website",
    whatsappnumber: "phone",
    phone2: "phone2",
    email2: "email2",
    telefon: "phone",
    link: "profileUrl",
    social: "handle"
  };
  // What a CSV column can become, in the words of the form.
  const IMPORT_FIELDS = [
    ["", "Do not import"], ["name", "Name"], ["firstName", "First name"], ["lastName", "Last name"], ["contact", "Email or phone"], ["email", "Email"],
    ["phone", "Phone"], ["handle", "Social handle"], ["person", "Person or company"], ["website", "Website"], ["profileUrl", "Profile link"], ["channel", "Channel"],
    ["stage", "Stage"], ["dealValue", "Deal value"], ["tags", "Tags"], ["owner", "Owner"], ["note", "Note"], ["followUpAt", "Next follow-up date"],
    ["followUpNote", "Follow-up note"], ["source", "Source"], ["sources", "All sources"], ["optedOut", "Opted out"], ["utmSource", "UTM source"],
    ["utmCampaign", "UTM campaign"], ["funnelName", "Funnel"], ["sourcePage", "Page"], ["variant", "Page version"], ["phone2", "Second phone"], ["email2", "Second email"],
    ["currency", "Currency"], ["lostReason", "Why it was lost"]
  ];
  const CHANNELS = ["Instagram", "WhatsApp Business", "Facebook Page", "LinkedIn Profile", "TikTok", "YouTube", "X (Twitter)", "Threads", "Website / Funnel", "Email", "Phone"];
  const PIPELINE = STAGES.filter(s => s.id !== "opted_out");
  // Lost means no deal now. It is not the same as opted out: a lost person may still be written to.
  const LOST = [["price", "Price"], ["no_answer", "No answer"], ["chose_another", "Chose another"], ["not_now", "Not now"]];
  const lostText = v => LOST.find(x => x[0] === v)?.[1] || String(v || "");
  const lostKey = v => { const t = String(v || "").trim(); return LOST.find(([id, label]) => id === t || label.toLowerCase() === t.toLowerCase())?.[0] || t.slice(0, 80); };
  const NOTE_KINDS = ["Note", "Call", "Message", "Meeting"];

  const CURRENCIES = ["USD", "PKR", "AED", "GBP", "EUR", "SAR", "INR", "CAD", "AUD"];
  const FIELD_KINDS = [["text", "Text"], ["number", "Number"], ["date", "Date"], ["choice", "List of choices"]];
  // Every way a person can arrive. The guide on the page, the source filter and the counts all read this list.
  const WAYS = [
    { id: "messages", label: "Messages", icon: "inbox", how: "Someone writes to you. Save them from the open chat, or pick people here.", page: "inbox", open: "Open Messages", people: true },
    { id: "comments", label: "Comments and Comment to DM", short: "Comments", icon: "comment", how: "Someone comments on a post, or gets a private message after a comment.", page: "comments", open: "Open Comments", people: true },
    { id: "whatsapp", label: "WhatsApp chats", short: "WhatsApp", icon: "whatsapp", how: "Every chat has a name and a number. Pick the ones to keep.", page: "whatsapp", open: "Open WhatsApp", people: true },
    { id: "outreach", label: "Brand outreach", icon: "send", how: "Brands you wrote to, with the messages, dates and reply.", page: "outreach", open: "Open Brand outreach", people: true },
    { id: "funnel", label: "Funnel forms", icon: "form", how: "Your form service collects the entries of a published page. Export them there and import the file here.", page: "sites", open: "Import form entries" },
    { id: "campaign", label: "Ad campaigns", icon: "ads", how: "People whose form entry carries the tag of a campaign are matched to it for you.", page: "campaigns", open: "Open campaigns" },
    { id: "file", label: "Phone or CSV file", short: "File", icon: "file", how: "Contacts exported from a phone (.vcf), from Google, or from any spreadsheet (.csv).", open: "Choose a file" },
    { id: "paste", label: "Paste a list", short: "Pasted list", icon: "paste", how: "Names, numbers, emails or @handles from a chat, a note or a sheet.", open: "Paste a list" },
    { id: "hand", label: "By hand", icon: "hand", how: "Write down one person you met or talked to.", open: "Add contact" }
  ];
  const TEXTS = [
    { id: "hello", label: "First hello", text: "Hello {name}, thanks for getting in touch. What do you need help with, and by when?" },
    { id: "follow", label: "Follow up", text: "Hello {name}, just checking in. Do you have any questions I can help with?" },
    { id: "price", label: "Price or offer", text: "Hello {name}, here is the price we talked about: {value}. Would you like to go ahead?" },
    { id: "call", label: "Plan a call", text: "Hello {name}, could we have a short call this week? Which day and time works for you?" },
    { id: "thanks", label: "Thank you", text: "Hello {name}, thank you for working with us. How is everything going so far?" }
  ];
  const ICONS = {
    inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
    comment: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
    whatsapp: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/><path d="M9.2 8.3c-.5 3.3 2.9 6.9 6.4 6.6.7-.1 1-1 .7-1.5l-1.4-.9-1 .7c-1-.4-1.8-1.200-2.200-2.200l.7-1-.8-1.500c-.5-.5-1.900-.9-2.400-.2z"/>',
    send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
    form: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 8h10M7 12h10M7 16h5"/>',
    ads: '<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.600 16.800a3 3 0 1 1-5.800-1.600"/>',
    file: '<path d="M14.500 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.500z"/><path d="M14 2v6h6"/><path d="M12 18v-6"/><path d="m9 15 3-3 3 3"/>',
    paste: '<rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M9 11h6M9 15h6"/>',
    hand: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/>',
    other: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a7 7 0 0 1 7-7h2a7 7 0 0 1 7 7v1"/>',
    phone: '<path d="M22 16.920v3a2 2 0 0 1-2.180 2 19.790 19.790 0 0 1-8.630-3.070 19.500 19.500 0 0 1-6-6 19.790 19.790 0 0 1-3.070-8.670A2 2 0 0 1 4.110 2h3a2 2 0 0 1 2 1.720 12.840 12.840 0 0 0 .7 2.810 2 2 0 0 1-.45 2.110L8.090 9.910a16 16 0 0 0 6 6l1.270-1.270a2 2 0 0 1 2.110-.45 12.840 12.840 0 0 0 2.810.7A2 2 0 0 1 22 16.920z"/>',
    mail: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-10 6L2 7"/>',
    note: '<path d="M12 20h9"/><path d="M16.500 3.500a2.120 2.120 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    meeting: '<path d="M8 2v4M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    move: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    stop: '<circle cx="12" cy="12" r="9"/><path d="m5.700 5.700 12.600 12.600"/>',
    link: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18"/>',
    close: '<path d="M18 6 6 18M6 6l12 12"/>',
    back: '<path d="m15 18-6-6 6-6"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    board: '<rect width="5" height="17" x="3" y="3.500" rx="1.500"/><rect width="5" height="11" x="9.500" y="3.500" rx="1.500"/><rect width="5" height="14" x="16" y="3.500" rx="1.500"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>'
  };
  const ico = (name, size = 16) => ICONS[name] ? `<svg class="crm-ico" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONS[name]}</svg>` : "";

  const $ = id => document.getElementById(id);
  const escH = s => String(s ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
  const uid = () => "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const norm = s => String(s || "").trim().toLowerCase().replace(/^@+/, "");
  const phoneDigits = s => String(s || "").replace(/\D+/g, "").replace(/^00(?=\d{7})/, "");
  // 0300 1234567 and +92 300 1234567 are one number: the local form drops its zero and gains a country code.
  const samePhone = (a, b) => {
    if (a.length < 7 || b.length < 7) return false;
    if (a === b) return true;
    const [local, full] = a[0] === "0" ? [a.slice(1), b] : b[0] === "0" ? [b.slice(1), a] : ["", ""];
    return local.length >= 8 && full[0] !== "0" && full.endsWith(local) && full.length - local.length >= 1 && full.length - local.length <= 3;
  };
  // Messages give a user name with or without the @. A name with a space, or in capitals, is the name of a person.
  const HANDLE_ON = /instagram|tiktok|twitter|threads|telegram|youtube|pinterest|snapchat|bluesky|reddit|twitch|kick/i;
  const handleIn = (sender, platform) => { const s = String(sender || "").trim(); return s.startsWith("@") ? s : HANDLE_ON.test(platform || "Instagram") && /^[a-z0-9_][a-z0-9._-]{1,48}$/.test(s) && /[a-z]/.test(s) ? "@" + s : ""; };
  const phoneTail = digits => digits.slice(-8);
  const notify = (msg, undo) => {
    if (typeof toast === "function") toast(msg, undo);
  };
  const list = v => Array.isArray(v) ? v : [];
  const clone = v => JSON.parse(JSON.stringify(v));
  const isDay = v => /^\d{4}-\d{2}-\d{2}$/.test(v || "") && !Number.isNaN(Date.parse(v + "T00:00:00Z")) && new Date(v + "T00:00:00Z").toISOString().slice(0, 10) === v;
  const today = () => typeof karachiDate === "function" ? karachiDate() : new Date().toISOString().slice(0, 10);
  // A follow-up is a day, or a full time when another part saved one. Lists and filters work with its day.
  const followTime = v => {
    const text = String(v || "").trim();
    if (/^\d{4}-\d{2}-\d{2}T/.test(text) && !Number.isNaN(Date.parse(text))) return text;
    return isDay(text.slice(0, 10)) ? text.slice(0, 10) : "";
  };
  const followDay = c => {
    if (!c.followUpAt || c.followUpDone) return "";
    if (isDay(c.followUpAt)) return c.followUpAt;
    return new Date(c.followUpAt).toLocaleDateString("sv-SE", { timeZone: typeof dayZone === "function" ? dayZone() : "Asia/Karachi" });
  };
  const addDays = (day, n) => new Date(Date.parse(day + "T00:00:00Z") + n * 86400000).toISOString().slice(0, 10);
  const dayText = day => isDay(day) ? new Date(day + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : "";
  const count = (n, one, many) => n + " " + (n === 1 ? one : many);
  const webUrl = v => { const u = String(v || "").trim(); return u && typeof safeUrl === "function" ? safeUrl(u) : /^https?:\/\//i.test(u) ? u : ""; };
  const emailOk = v => !v || /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]{2,}$/.test(v);
  const phoneOk = v => !v || (/^[+\d(][\d\s().\/-]*$/.test(v) && phoneDigits(v).length >= 5 && phoneDigits(v).length <= 15);

  let contacts = [];
  let selectedId = "";
  let activeView = "list";
  let lastImportStatus = "";
  let listLimit = 200;
  let detailOpen = false;
  let timelineAll = false;
  let editingStep = "";
  let guideOpen = false, picking = false, editingValue = false, moreWays = false;
  let importTo = null;
  const picked = new Set();
  let lastPick = "";
  // Text typed in the detail panel and not saved yet, kept per contact so a repaint or a look at someone else never loses it.
  const drafts = new Map();

  function normalizeStage(raw, optedOut) {
    if (optedOut) return "opted_out";
    const key = String(raw || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "");
    return STAGE_ALIASES[key] || "lead";
  }

  function parseDealValue(raw) {
    if (raw === null || raw === undefined) return null;
    if (typeof raw === "number") {
      if (!Number.isFinite(raw) || raw < 0 || raw > 1e12) return undefined;
      return Math.round(raw * 100) / 100;
    }
    const cleaned = String(raw).trim().replace(/^(?:[A-Z]{3}|Rs\.?|[$€£₹])\s*/i, "").replace(/\s*(?:[A-Z]{3}|[$€£₹])$/i, "").replace(/,/g, "");
    if (cleaned === "" || cleaned === "—" || cleaned === "-") return null;
    if (!/^\d+(?:\.\d+)?$/.test(cleaned)) return undefined;
    const n = Number(cleaned);
    if (!Number.isFinite(n) || n < 0 || n > 1e12) return undefined;
    return Math.round(n * 100) / 100;
  }

  function parseBool(raw) {
    if (typeof raw === "boolean") return raw;
    const key = String(raw || "").trim().toLowerCase();
    return ["true", "1", "yes", "y", "dnc", "opted_out", "opted out"].includes(key);
  }

  // Amounts saved before a currency could be chosen were entered in US dollars.
  const codeOf = v => /^[A-Z]{3}$/.test(String(v || "").trim().toUpperCase()) ? String(v).trim().toUpperCase() : "";
  // A deal keeps its own currency. One without it is in the currency of the workspace (Settings, Workspace).
  const usualCurrency = () => typeof currencyCode === "function" ? currencyCode() : "USD";
  const currencyOf = c => codeOf(c?.currency) || usualCurrency();
  const moneyFormats = new Map();
  function money(val, currency, forceCents = false) {
    const n = Number(val);
    if (val === null || val === undefined || val === "" || !Number.isFinite(n)) return "";
    const code = codeOf(currency) || usualCurrency(), digits = forceCents || !Number.isInteger(n) ? 2 : 0;
    if (!moneyFormats.has(code + digits)) moneyFormats.set(code + digits, new Intl.NumberFormat("en-US", { style: "currency", currency: code, minimumFractionDigits: digits, maximumFractionDigits: digits }));
    return moneyFormats.get(code + digits).format(n);
  }
  const dealText = (c, forceCents) => money(c.dealValue, currencyOf(c), forceCents);
  const valued = c => c.dealValue !== null && Number.isFinite(c.dealValue);
  // Different currencies are never added together.
  function sumText(rows, forceCents) {
    const sums = new Map();
    for (const c of rows) if (valued(c)) sums.set(currencyOf(c), (sums.get(currencyOf(c)) || 0) + c.dealValue);
    return [...sums].sort((a, b) => b[1] - a[1]).map(([code, n]) => money(n, code, forceCents)).join(" + ");
  }

  // Own fields, the usual currency and the last view live in the shared settings object, so backups and "Clear all data" cover them.
  const MAX_VIEWS = 12;
  const isMap = v => Boolean(v) && typeof v === "object" && !Array.isArray(v);
  function crmPrefs() {
    const raw = typeof appPrefs === "function" && isMap(appPrefs().crm) ? appPrefs().crm : {};
    return { ...raw, currency: usualCurrency(), fields: list(raw.fields).filter(f => f?.id && f.label).slice(0, 30),
      views: list(raw.views).filter(v => v?.id && v.name).slice(0, MAX_VIEWS) };
  }
  const setCrmPrefs = patch => { if (typeof setAppPrefs !== "function") return false; const { currency, ...now } = crmPrefs(); return setAppPrefs({ crm: { ...now, ...patch } }) !== false; };
  const customOf = c => isMap(c?.custom) ? c.custom : {};

  function hasFractionalDeals(list) {
    return list.some(c => c.dealValue !== null && Number.isFinite(c.dealValue) && !Number.isInteger(c.dealValue));
  }

  // Other funnels this person came through as well. Their first funnel stays in funnelId.
  const moreFunnels = (ids, main) => { const more = [...new Set(list(ids).filter(x => typeof x === "string" && x && x !== main))].slice(0, 20); return more.length ? more : undefined; };

  function normalizeContact(raw) {
    if (!raw || typeof raw !== "object" || !raw.id) return null;
    const opted = Boolean(raw.optedOut || raw.stage === "opted_out");
    const stage = normalizeStage(raw.stage, opted);
    const dealParsed = parseDealValue(raw.dealValue);
    return {
      ...raw,
      id: String(raw.id),
      name: String(raw.name || raw.handle || raw.email || raw.phone || "Contact").trim(),
      email: String(raw.email || "").trim(),
      phone: String(raw.phone || "").trim(),
      handle: String(raw.handle || "").trim(),
      channel: String(raw.channel || "Instagram").trim(),
      source: String(raw.source || "Manual").trim(),
      stage,
      optedOut: stage === "opted_out",
      lostReason: stage === "lost" ? lostKey(raw.lostReason) : "",
      dealValue: dealParsed === undefined ? null : dealParsed,
      utmSource: String(raw.utmSource || "").trim(),
      utmCampaign: String(raw.utmCampaign || "").trim(),
      funnelName: String(raw.funnelName || "").trim(),
      funnelId: String(raw.funnelId || "").trim(),
      funnelIds: moreFunnels(raw.funnelIds, raw.funnelId),
      tags: Array.isArray(raw.tags) ? raw.tags.map(t => String(t || "").trim()).filter(Boolean) : [],
      owner: String(raw.owner || "").trim(),
      createdAt: raw.createdAt || new Date().toISOString(),
      updatedAt: raw.updatedAt || raw.createdAt || new Date().toISOString(),
      timeline: Array.isArray(raw.timeline) ? raw.timeline.slice(0, 100) : [],
      person: String(raw.person || "").trim(),
      website: String(raw.website || "").trim(),
      profileUrl: String(raw.profileUrl || "").trim(),
      followUpAt: followTime(raw.followUpAt),
      followUpNote: String(raw.followUpNote || "").trim(),
      followUpDone: Boolean(raw.followUpDone),
      currency: codeOf(raw.currency),
      custom: customOf(raw),
      tasks: list(raw.tasks).filter(t => t?.id && String(t.text || "").trim()).slice(0, 50),
      sources: [...new Set([String(raw.source || "Manual"), ...list(raw.sources)].map(x => String(x || "").trim()).filter(Boolean))].slice(0, 30)
    };
  }

  // Adds a follow-up from another place. One that is already planned, or was just done, is left alone.
  function giveFollowUp(c, p) {
    const at = followTime(p.followUpAt), note = String(p.followUpNote || "").trim();
    if (at && !followDay(c) && !(c.followUpDone && c.followUpAt === at)) {
      c.followUpNote = note || (c.followUpDone ? "" : c.followUpNote);
      c.followUpAt = at;
      c.followUpDone = false;
    } else if (note && !c.followUpNote) c.followUpNote = note;
  }

  function addSource(c, source) {
    const s = String(source || "").trim();
    if (s && !list(c.sources).includes(s)) c.sources = [...list(c.sources), s].slice(0, 30);
  }

  // Other steps wait in "tasks". The nearest open one with a day is always the follow-up, because the bell, Today and WhatsApp read that one.
  function nextStep(c) {
    if (followDay(c)) return;
    const open = list(c.tasks).filter(t => !t.done && isDay(t.due)).sort((a, b) => a.due.localeCompare(b.due))[0];
    if (!open) return;
    c.tasks = c.tasks.filter(t => t !== open);
    c.followUpAt = open.due;
    c.followUpNote = open.text;
    c.followUpDone = false;
  }

  function addStep(c, text, day) {
    const now = followDay(c), put = (t, due) => { c.tasks = [...list(c.tasks), { id: uid(), text: t || "Follow up", due: isDay(due) ? due : "", done: false }].slice(-50); };
    if (!day || (now && now <= day)) return put(text, day);
    if (now) put(c.followUpNote, now);
    c.followUpAt = day;
    c.followUpNote = text;
    c.followUpDone = false;
  }

  function load(strict = false, observe) {
    try {
      const saved = localStorage.getItem(KEY);
      observe?.(saved);
      const raw = JSON.parse(saved ?? "[]");
      const parsed = Array.isArray(raw) ? raw.map(normalizeContact) : [];
      if (strict && (!Array.isArray(raw) || parsed.some(row => !row))) throw new Error("Unreadable contact list");
      contacts = parsed.filter(Boolean);
    } catch (error) {
      if (strict) throw error;
      contacts = [];
    }
    return contacts;
  }

  function save(onError) {
    try {
      const raw = JSON.stringify(contacts.slice(0, MAX_CONTACTS));
      localStorage.setItem(KEY, raw);
      if (typeof window.recordBackupBaselineKey === "function") window.recordBackupBaselineKey(KEY, raw);
      else window.recordBackupBaseline?.(KEY, raw);
      return true;
    } catch (error) {
      if (onError) onError(error);
      else notify("Browser storage is full. Export a backup and delete old entries to make room.");
      return false;
    }
  }

  function extractUtmFromText(rawText) {
    if (!rawText || typeof rawText !== "string") return { utmSource: "", utmCampaign: "" };
    const urlMatch = rawText.match(/https?:\/\/[^\s"'<>]+/i);
    const candidate = urlMatch
      ? urlMatch[0]
      : (rawText.includes("utm_") ? "https://example.invalid/?" + rawText.replace(/^[?#]+/, "") : "");
    if (!candidate) return { utmSource: "", utmCampaign: "" };
    try {
      const params = new URL(candidate).searchParams;
      return {
        utmSource: String(params.get("utm_source") || "").trim(),
        utmCampaign: String(params.get("utm_campaign") || "").trim()
      };
    } catch {
      return { utmSource: "", utmCampaign: "" };
    }
  }

  function extractAttribution(payload) {
    const p = payload && typeof payload === "object" ? payload : {};
    const attr = p.attribution && typeof p.attribution === "object" ? p.attribution : {};
    const fromUrl = extractUtmFromText(p.url || p.landingUrl || p.note || "");

    let utmSource = String(
      p.utmSource ?? p.utm_source ?? attr.utmSource ?? attr.utm_source ?? fromUrl.utmSource ?? ""
    ).trim();
    let utmCampaign = String(
      p.utmCampaign ?? p.utm_campaign ?? p.campaignName ?? p.campaign ?? attr.utmCampaign ?? attr.utm_campaign ?? fromUrl.utmCampaign ?? ""
    ).trim();
    let funnelName = String(
      p.funnelName ?? p.funnel_name ?? p.funnel ?? p.siteName ?? p.projectName ?? attr.funnelName ?? attr.funnel_name ?? ""
    ).trim();

    const src = String(p.source || "").trim();
    const ch = String(p.channel || "").trim();
    const isManualSrc = !src || /^manual\b/i.test(src) || /^csv\b/i.test(src);

    if (!funnelName && !isManualSrc && (ch === "Website / Funnel" || src.includes("›"))) {
      funnelName = src;
    }
    if (!utmSource && !isManualSrc) {
      const srcLow = src.toLowerCase();
      if (ch === "Website / Funnel" || src.includes("›")) {
        const tagList = Array.isArray(p.tags) ? p.tags.map(t => String(t || "").toLowerCase()) : [];
        utmSource = tagList.includes("bio") || tagList.includes("link-in-bio") ? "link_in_bio" : "site_funnel";
      } else if (srcLow.includes("outreach")) {
        utmSource = "outreach";
      } else if (srcLow.includes("ai dm") || srcLow.includes("campaign") || srcLow.includes("flow")) {
        utmSource = "campaign_dm";
      }
    }
    return { utmSource, utmCampaign, funnelName };
  }

  // Social usernames are namespaced by platform, unlike an explicit email or phone.
  function contactChannelKey(channel) {
    const value = String(channel || "").trim() || "Instagram";
    return norm(resolvePlatform(value) || value);
  }

  // One person: the same email, phone, or handle on the same platform. A name counts only when nothing better is known.
  function personMatcher(payload) {
    const keyEmail = norm(payload.email);
    const keyHandle = norm(payload.handle);
    const keyPhone = phoneDigits(payload.phone);
    const keyName = norm(payload.name);
    const keyChannel = norm(payload.channel);
    const keyHandleChannel = contactChannelKey(payload.channel);
    const hasUniqueKey = Boolean(keyEmail || keyHandle || keyPhone.length >= 7);
    return c => {
      const old = c.aliases;
      return (keyEmail && (norm(c.email) === keyEmail || list(old?.emails).some(x => norm(x) === keyEmail))) ||
        (keyHandle && ((norm(c.handle) === keyHandle && contactChannelKey(c.channel) === keyHandleChannel) || list(old?.handles).includes(keyHandleChannel + "|" + keyHandle))) ||
        (keyPhone.length >= 7 && (samePhone(phoneDigits(c.phone), keyPhone) || list(old?.phones).some(x => samePhone(phoneDigits(x), keyPhone)))) ||
        (!hasUniqueKey && keyName && ((norm(c.name) === keyName && (!keyChannel || norm(c.channel) === keyChannel)) || list(old?.names).some(x => keyChannel ? x === keyChannel + "|" + keyName : x.endsWith("|" + keyName))));
    };
  }

  function findExisting(payload) {
    return contacts.find(personMatcher(payload));
  }

  // A contact belongs to a funnel by id, by saved funnel name, or by an older "Project › Step" source.
  function belongsToFunnel(c, funnel) {
    if (!c || !funnel) return false;
    if (funnel.id && list(c.funnelIds).includes(funnel.id)) return true;
    if (c.funnelId) return c.funnelId === funnel.id;
    const key = norm(funnel.name);
    if (!key) return false;
    if (c.funnelName) return norm(c.funnelName) === key;
    if (c.channel !== "Website / Funnel") return false;
    return norm(String(c.source || "").split("›")[0]) === key;
  }

  // The funnel of this person was deleted, so they are free for another one. Without a list of funnels nothing is called deleted.
  let funnelIdsNow = null;
  function funnelGone(c) {
    if (!c?.funnelId) return false;
    if (!funnelIdsNow) { funnelIdsNow = new Set(savedFunnels().map(p => p.id)); Promise.resolve().then(() => { funnelIdsNow = null; }); }
    return funnelIdsNow.size > 0 && ![c.funnelId, ...list(c.funnelIds)].some(id => funnelIdsNow.has(id));
  }

  function hasFunnel(c) {
    return Boolean(c && !funnelGone(c) && (c.funnelId || c.funnelName || c.channel === "Website / Funnel"));
  }

  function funnelContacts(funnel) {
    return load().filter(c => belongsToFunnel(c, funnel));
  }

  // One pass over Contacts, then constant-time checks. Same identity rules as findExisting.
  function createFinder() {
    load();
    const emails = new Map(), handles = new Map(), phones = new Map(), names = new Map();
    const keep = (map, key, c) => { if (key && !map.has(key)) map.set(key, c); };
    for (const c of contacts) {
      keep(emails, norm(c.email), c);
      if (norm(c.handle)) keep(handles, contactChannelKey(c.channel) + "|" + norm(c.handle), c);
      for (const email of list(c.aliases?.emails)) keep(emails, norm(email), c);
      for (const key of list(c.aliases?.handles)) keep(handles, key, c);
      for (const key of list(c.aliases?.names)) keep(names, key, c);
      for (const phone of [c.phone, ...list(c.aliases?.phones)]) {
        const digits = phoneDigits(phone), tail = phoneTail(digits);
        if (digits.length >= 7) phones.set(tail, [...(phones.get(tail) || []), [digits, c]]);
      }
      if (norm(c.name)) {
        keep(names, norm(c.channel) + "|" + norm(c.name), c);
        keep(names, "|" + norm(c.name), c);
      }
    }
    return payload => {
      const email = norm(payload.email), handle = norm(payload.handle), digits = phoneDigits(payload.phone);
      if (email || handle || digits.length >= 7) {
        return (email && emails.get(email)) ||
          (handle && handles.get(contactChannelKey(payload.channel) + "|" + handle)) ||
          (digits.length >= 7 && (phones.get(phoneTail(digits)) || []).find(([d]) => samePhone(d, digits))?.[1]) || null;
      }
      return names.get(norm(payload.channel) + "|" + norm(payload.name)) || null;
    };
  }

  // Adds people the owner picked to one funnel in a single save, so a full disk never leaves half a list.
  function addToFunnel(people, funnel) {
    let before;
    try { load(true, saved => { before = saved; }); } catch { return { ok: false, reason: "read" }; }
    let added = 0, linked = 0, skipped = 0;
    funnelIdsNow = null;
    for (const person of Array.isArray(people) ? people : []) {
      const existing = findExisting(person);
      if (existing && (existing.optedOut || hasFunnel(existing))) { skipped++; continue; }
      if (!existing && contacts.length >= MAX_CONTACTS) { skipped++; continue; }
      const saved = upsert({ ...person, funnelId: funnel.id, funnelName: funnel.name }, { silent: true, skipLoad: true, dedupeTimeline: true });
      if (!saved) { skipped++; continue; }
      if (existing) linked++; else added++;
    }
    if (!added && !linked) return { ok: false, reason: "none", skipped };
    let reason = "write";
    if (!save(error => { if (error?.name === "QuotaExceededError") reason = "quota"; })) {
      load();
      return { ok: false, reason };
    }
    const after = localStorage.getItem(KEY);
    render();
    return {
      ok: true, added, linked, skipped,
      undo() {
        try {
          if (localStorage.getItem(KEY) !== after) return false;
          if (before === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, before);
        } catch { return false; }
        load();
        render();
        return true;
      }
    };
  }

  // Keeps saved contacts attached when their project gets a new name.
  function renameFunnel(funnel, previousName) {
    if (!funnel?.id || !String(funnel.name || "").trim() || norm(previousName) === norm(funnel.name)) return 0;
    try { load(true); } catch { return 0; }
    const old = { id: funnel.id, name: previousName };
    let changed = 0;
    for (const c of contacts) {
      if (list(c.funnelIds).includes(funnel.id) || !belongsToFunnel(c, old)) continue;
      c.funnelId = funnel.id;
      c.funnelName = funnel.name;
      changed++;
    }
    if (changed && !save()) { load(); return 0; }
    if (changed) render();
    return changed;
  }

  function upsert(payload, opts = {}) {
    if (!opts.skipLoad) load();
    const p = payload && typeof payload === "object" ? payload : {};
    const existing = findExisting(p);
    const now = new Date().toISOString();
    // The day it really happened, and the message it came from, when the sender knows them.
    const seen = p.note ? (p.ref || p.noteAt ? p : traceNote(p)) : null, seenDay = isDay(seen?.noteAt);
    const event = p.note ? { at: seenDay ? seen.noteAt + "T07:00:00.000Z" : seen.noteAt || now, source: p.source || "Workspace", text: String(p.note), ...(seenDay ? { day: true } : {}), ...(seen.ref ? { ref: seen.ref } : {}) } : null;
    const rawDeal = p.dealValue ?? p.deal_value ?? p.value ?? p.amount;
    const parsedDeal = parseDealValue(rawDeal);
    const dealValue = parsedDeal === undefined ? null : parsedDeal;
    const attr = extractAttribution(p);
    // A form entry carries the tag of its campaign too, so a second campaign also counts this person.
    const tags = [...list(p.tags), p.funnelId && attr.utmCampaign].map(t => String(t || "").trim()).filter(Boolean);

    if (existing) {
      if (p.name && !existing.name) existing.name = String(p.name).trim();
      if (p.email && !existing.email) existing.email = String(p.email).trim();
      if (p.phone && !existing.phone) existing.phone = String(p.phone).trim();
      if (p.handle && !existing.handle) existing.handle = String(p.handle).trim();
      if (p.channel && !existing.channel) existing.channel = String(p.channel).trim();
      if (dealValue !== null && existing.dealValue === null) { existing.dealValue = dealValue; existing.currency = codeOf(p.currency) || crmPrefs().currency; }
      if (isMap(p.custom)) existing.custom = { ...p.custom, ...Object.fromEntries(Object.entries(customOf(existing)).filter(([, v]) => v !== "")) };
      if (attr.utmSource && !existing.utmSource) existing.utmSource = attr.utmSource;
      if (attr.utmCampaign && !existing.utmCampaign) existing.utmCampaign = attr.utmCampaign;
      if (attr.funnelName && (!existing.funnelName || (p.funnelId && funnelGone(existing)))) {
        existing.funnelName = attr.funnelName;
        if (p.funnelId) existing.funnelId = String(p.funnelId);
      } else if (p.funnelId && !belongsToFunnel(existing, { id: String(p.funnelId), name: attr.funnelName })) existing.funnelIds = moreFunnels([...list(existing.funnelIds), String(p.funnelId)], existing.funnelId);
      if (list(p.funnelIds).length) existing.funnelIds = moreFunnels([...list(existing.funnelIds), ...p.funnelIds], existing.funnelId);
      if (p.owner && !existing.owner) existing.owner = String(p.owner).trim();
      for (const k of ["person", "website", "profileUrl"]) if (p[k] && !existing[k]) existing[k] = String(p[k]).trim();
      giveFollowUp(existing, p);
      addSource(existing, p.source);
      list(p.sources).forEach(x => addSource(existing, x));
      if (p.optedOut || normalizeStage(p.stage, false) === "opted_out") {
        existing.optedOut = true;
        existing.stage = "opted_out";
      }
      if (tags.length) existing.tags = [...new Set([...(existing.tags || []), ...tags])];
      if (event) {
        const dupTimeline = opts.dedupeTimeline && (existing.timeline || []).some(
          t => t && ((t.source === event.source && t.text === event.text) || (event.ref && t.ref === event.ref))
        );
        if (!dupTimeline) existing.timeline = [event, ...(existing.timeline || [])].slice(0, 100);
        if (!dupTimeline && event.at !== now) existing.timeline.sort((a, b) => String(b.at).localeCompare(String(a.at)));
      }
      existing.updatedAt = now;
      if (!opts.silent) {
        if (!save()) { load(); render(); return null; }
        render();
      }
      return existing;
    }

    if (contacts.length >= MAX_CONTACTS) {
      if (!opts.silent) notify("Contacts has reached the 2,000 contact limit. Delete an older contact before adding another.");
      return null;
    }
    // A brand that asked Outreach not to write again stays opted out here too.
    // So does a person who wrote STOP in WhatsApp.
    const optedOut = Boolean(p.optedOut || stoppedInWhatsApp(p.phone) || normalizeStage(p.stage, false) === "opted_out" || (p.handle && typeof outStopped === "function" && outStopped(p.handle)));
    const stage = normalizeStage(p.stage, optedOut);
    const created = {
      id: uid(),
      name: String(p.name || p.handle || p.email || p.phone || "Contact").trim(),
      email: String(p.email || "").trim(),
      phone: String(p.phone || "").trim(),
      handle: String(p.handle || "").trim(),
      channel: String(p.channel || "Instagram").trim(),
      source: String(p.source || "Manual").trim(),
      stage,
      optedOut: stage === "opted_out",
      lostReason: stage === "lost" ? lostKey(p.lostReason) : "",
      dealValue,
      currency: codeOf(p.currency) || (dealValue === null ? "" : crmPrefs().currency),
      custom: customOf(p),
      utmSource: attr.utmSource,
      utmCampaign: attr.utmCampaign,
      funnelName: attr.funnelName,
      funnelId: attr.funnelName && p.funnelId ? String(p.funnelId) : "",
      funnelIds: moreFunnels(p.funnelIds, p.funnelId),
      tags,
      owner: String(p.owner || "").trim(),
      createdAt: now,
      updatedAt: now,
      timeline: event ? [event] : [{ at: now, source: p.source || "Manual", text: "Added to Contacts" }],
      person: String(p.person || "").trim(),
      website: String(p.website || "").trim(),
      profileUrl: String(p.profileUrl || "").trim(),
      followUpAt: optedOut ? "" : followTime(p.followUpAt),
      followUpNote: optedOut ? "" : String(p.followUpNote || "").trim(),
      followUpDone: false,
      sources: []
    };
    addSource(created, created.source);
    list(p.sources).forEach(x => addSource(created, x));
    if (contacts.length >= MAX_CONTACTS) {
      if (!opts.silent) notify("Contacts reached the " + MAX_CONTACTS.toLocaleString("en") + "-contact limit. Export and remove older entries first.");
      return null;
    }
    contacts.unshift(created);
    if (!opts.silent) {
      if (!save()) {
        contacts.shift();
        render();
        return null;
      }
      selectedId = created.id;
      render();
    }
    return created;
  }

  // The manual source owns its success/error copy. Commit before reporting success.
  function saveManualSource(payload) {
    try { load(true); } catch { return { ok: false, reason: "read" }; }
    if (contacts.length > MAX_CONTACTS || (contacts.length === MAX_CONTACTS && !findExisting(payload))) {
      return { ok: false, reason: "capacity" };
    }
    const existed = Boolean(findExisting(payload));
    const selected = upsert(payload, { silent: true, skipLoad: true, dedupeTimeline: true });
    let reason = "write";
    if (!save(error => { if (error?.name === "QuotaExceededError") reason = "quota"; })) {
      load();
      return { ok: false, reason };
    }
    selectedId = selected.id;
    render();
    return { ok: true, id: selected.id, existed };
  }

  const get = id => contacts.find(c => c.id === String(id)) || null;

  // Many contacts, one save and one Undo.
  let bulkUndo = null;
  function changeMany(ids, fn, msg) {
    let before;
    try { load(true, raw => { before = raw; }); } catch { notify("Your contact list could not be read. Reload the page and try again"); return null; }
    const hit = contacts.filter(c => ids.has(c.id)).filter(c => { const did = fn(c) !== false; if (did) c.updatedAt = new Date().toISOString(); return did; });
    if (!hit.length) { render(); return []; }
    if (!save()) { load(); render(); return null; }
    render();
    const back = undoTo(before);
    bulkUndo = back;
    if (msg) notify(typeof msg === "function" ? msg(hit) : msg, back);
    return hit;
  }

  // Finds the message or chat behind a save that only sent its words, so the history gets the right day and a link back.
  function traceNote(p) {
    const source = String(p.source || ""), note = String(p.note || "");
    if (/^whatsapp/i.test(source) && p.phone) {
      const chat = whatsappChats().find(t => samePhone(phoneDigits(t.phone), phoneDigits(p.phone)));
      return chat ? { ref: "wa:" + chat.id, noteAt: list(chat.messages).filter(m => m?.direction === "inbound").map(m => String(m.timestamp || "")).sort().pop() || "" } : {};
    }
    const said = /^(Comment|DM): ([\s\S]*)$/.exec(note);
    if (!said) return {};
    const who = [p.handle, p.name].map(norm).filter(Boolean), channel = contactChannelKey(p.channel);
    const row = inboxRows().find(x => x && (x.kind === "comment") === (said[1] === "Comment") && who.includes(norm(x.sender)) && contactChannelKey(x.platform) === channel && String(x.message || "").startsWith(said[2]));
    return row ? { ref: "inbox:" + row.id, noteAt: row.received_at || "" } : {};
  }

  // Chats kept in this browser. With a WhatsApp server the chats live there and are not listed here.
  function whatsappChats() {
    try {
      if (!window.OmniWhatsAppInbox?.threads?.().length) return [];
      const rows = JSON.parse(localStorage.getItem("sm-wa-local-threads") || "[]");
      return list(rows).filter(t => t?.id && t.id !== "local-demo-1" && phoneDigits(t.phone).length >= 7);
    } catch { return []; }
  }

  function stoppedInWhatsApp(phone) {
    const digits = phoneDigits(phone);
    if (digits.length < 7) return false;
    try { return list(JSON.parse(localStorage.getItem("sm-wa-local-threads") || "[]")).some(t => t?.optedOut && samePhone(phoneDigits(t.phone), digits)); } catch { return false; }
  }

  // One place for a change to one contact: it reads the newest list, saves, repaints, and gives an Undo for that contact only.
  function change(id, fn, msg, opts = {}) {
    load();
    const c = get(id);
    if (!c) { notify("This contact no longer exists"); render(); return null; }
    const before = clone(c), at = contacts.indexOf(c);
    fn(c);
    c.updatedAt = new Date().toISOString();
    if (!save()) { load(); render(); return null; }
    render();
    const undo = () => { putBack(before, at); opts.undo?.(); };
    if (msg) notify(typeof msg === "function" ? msg(c) : msg, undo);
    return { contact: c, undo };
  }

  function putBack(before, at) {
    load();
    const i = contacts.findIndex(c => c.id === before.id);
    if (i >= 0) contacts[i] = normalizeContact(before);
    else contacts.splice(Math.min(Math.max(at, 0), contacts.length), 0, normalizeContact(before));
    if (!save()) load();
    drafts.delete(before.id);
    selectedId = before.id;
    render();
  }

  // For work on many contacts at once. It refuses when the list changed in between, so it never overwrites newer work.
  function undoTo(before) {
    const after = localStorage.getItem(KEY);
    return () => {
      try {
        if (localStorage.getItem(KEY) !== after) { setTimeout(() => notify("Contacts changed since then, so this can no longer be undone"), 0); return false; }
        if (before === null || before === undefined) localStorage.removeItem(KEY); else localStorage.setItem(KEY, before);
        if (before !== null && before !== undefined) window.recordBackupBaselineKey?.(KEY, before);
      } catch { return false; }
      load();
      render();
      return true;
    };
  }

  const addEvent = (c, source, text) => { c.timeline = [{ at: new Date().toISOString(), source, text }, ...list(c.timeline)].slice(0, 100); };
  const lastStage = c => PIPELINE.some(s => s.id === c.stageBefore) ? c.stageBefore : "lead";
  const plainBrand = v => typeof outStopKey === "function" ? outStopKey(v) : norm(v);

  // ---- Outreach and Contacts share one person ----
  // Brings a brand over with its real dates. Entries carry a ref, so a second save updates them and never repeats them.
  function saveFromOutreach(o, { quiet = false, batch = false } = {}) {
    let before;
    if (!batch) try { load(true, raw => { before = raw; }); } catch { notify("Your contact list could not be read. Reload the page and try again"); return null; }
    const brand = String(o.brand || ""), handle = brand.startsWith("@") ? brand : "";
    let channel = "Instagram";
    try { if (o.profile_url) channel = (typeof resolvePlatform === "function" && resolvePlatform(new URL(o.profile_url).hostname)) || "Instagram"; } catch {}
    if (!handle && !o.profile_url) channel = o.phone ? "WhatsApp Business" : o.email ? "Email" : "Instagram";
    const payload = {
      name: brand, handle, channel, email: o.email || "", phone: o.phone || "", person: o.person || "", website: o.website || "", profileUrl: o.profile_url || "",
      source: "Brand outreach", stage: o.status === "replied" ? "qualified" : "lead", utmSource: "outreach", tags: ["outreach"],
      followUpAt: o.outcome === "not_now" ? o.revisit || "" : "", followUpNote: o.next_action || (o.outcome === "not_now" ? "Contact again" : "")
    };
    const known = (o.contact_id && get(o.contact_id)) || findExisting(payload) || (!handle && contacts.find(c => norm(c.name) === norm(brand))) || null;
    if (!known && contacts.length >= MAX_CONTACTS) { notify("Contacts has reached the 2,000 contact limit. Delete an older contact first."); return null; }
    const was = known ? clone(known) : null, at = known ? contacts.indexOf(known) : 0;
    let c = known;
    if (c) {
      for (const k of ["email", "phone", "handle", "person", "website", "profileUrl", "utmSource"]) if (payload[k] && !c[k]) c[k] = payload[k];
      giveFollowUp(c, payload);
      if (c.stage === "lead" && payload.stage === "qualified") c.stage = "qualified";
      c.tags = [...new Set([...list(c.tags), "outreach"])];
      addSource(c, payload.source);
    } else c = upsert(payload, { silent: true, skipLoad: true });
    if (!c) return null;
    if (typeof outStopped === "function" && outStopped(brand) && !c.optedOut) { c.stageBefore = c.stage; c.stage = "opted_out"; c.optedOut = true; }
    const ref = "outreach:" + o.id + ":", d = o.statusDates || {}, rows = [];
    const put = (key, day, text) => { if (day && text) rows.push({ at: day + "T07:00:00.000Z", day: true, source: "Brand outreach", text, ref: ref + key }); };
    if (o.website_issue) put("issue", o.date, "Website issue: " + o.website_issue);
    for (const [key, day, text] of outreachEvents(o)) put(key, day, text);
    if (o.note) put("note", o.statusDate || o.date, "Outreach note: " + o.note);
    if (o.next_action) put("next", d.replied || o.statusDate || o.date, "Next action: " + o.next_action);
    c.timeline = [...list(c.timeline).filter(t => !String(t?.ref || "").startsWith(ref) && !(!was && t?.text === "Added to Contacts")), ...rows]
      .sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 100);
    c.updatedAt = new Date().toISOString();
    if (batch) return { contact: c, created: !was };
    if (!save()) { load(); render(); return null; }
    if (!quiet) selectedId = c.id;
    render();
    return {
      contact: c, created: !was,
      undo() {
        if (was) return putBack(was, at);
        load();
        contacts = contacts.filter(x => x.id !== c.id);
        if (!save()) load();
        render();
      }
    };
  }

  // What happened with a brand in Outreach: every message with its day, the answer, and how it ended.
  function outreachEvents(o) {
    const d = o.statusDates || {}, m = o.messages || {}, more = o.more_dates || {}, worth = outMoney(o);
    const rows = OUT_KEYS.map(key => [key, d[key] || more[key], OUT_STEPS[key] + " sent" + (m[key] ? ": " + m[key] : ""), true]);
    rows.push(["reply", d.replied, o.reply ? "Replied: " + o.reply : "Replied"]);
    rows.push(["closed", d.closed, o.stage === "won" ? "Won" + (worth ? ": " + worth : "") : (o.stage === "lost" ? "Lost" : "Closed without a deal") + (o.lost_why ? ": " + o.lost_why : "")]);
    return rows.filter(r => r[1]);
  }
  function outreachRowsFor(c) {
    const rows = typeof outreach !== "undefined" && Array.isArray(outreach) ? outreach : [];
    const key = c.handle ? plainBrand(c.handle) : "";
    return rows.filter(o => o && (o.contact_id === c.id || (key && plainBrand(o.brand) === key) || (!c.handle && norm(o.brand) === norm(c.name))));
  }

  // An opt-out set here also stops reminders and message texts in Outreach.
  // Stopping also covers a brand that only shares the name. Allowing again undoes just what this contact stopped.
  const sameBrandName = (c, brand) => {
    const key = plainName(brand);
    return key.length >= 2 && (key === plainName(c.name) || key === plainName(c.handle));
  };
  function tellOutreach(c, on) {
    const done = [];
    if (typeof setOutreachStop !== "function") return done;
    const byName = on
      ? (Array.isArray(outreach) ? outreach : []).filter(o => o && sameBrandName(c, o.brand))
      : outStopRows().filter(x => x.contact === c.id);
    const brands = new Set([...(c.handle && contactChannelKey(c.channel) === "instagram" ? [c.handle] : []), ...outreachRowsFor(c).map(o => o.brand), ...byName.map(o => o.brand)]);
    for (const brand of brands) if (outStopped(brand) !== on && setOutreachStop(brand, on, c.id)) done.push(brand);
    return done;
  }
  // People who were just saved as opted out. Gives back the way to take exactly these stops off again.
  function stopOutreach(people) {
    const done = people.map(c => [c.id, tellOutreach(c, true)]);
    return () => done.forEach(([id, brands]) => brands.forEach(brand => setOutreachStop(brand, false, id)));
  }

  // Called by Outreach when a brand is marked, or cleared, as do not contact.
  function outreachOptOut(brand, on) {
    load();
    const key = plainBrand(brand);
    const linked = new Set((typeof outreach !== "undefined" && Array.isArray(outreach) ? outreach : []).filter(o => plainBrand(o.brand) === key).map(o => o.contact_id).filter(Boolean));
    const stoppedHere = c => list(c.timeline).find(e => e?.source === "Compliance")?.text === "Marked as do not contact in Outreach";
    const hit = contacts.filter(c => (linked.has(c.id) || (c.handle && plainBrand(c.handle) === key) || (!c.handle && norm(c.name) === norm(brand)) || (sameBrandName(c, brand) && (on || stoppedHere(c)))) && Boolean(c.optedOut) !== on);
    if (!hit.length) return 0;
    for (const c of hit) {
      if (on) { c.stageBefore = c.stage; c.stage = "opted_out"; c.optedOut = true; addEvent(c, "Compliance", "Marked as do not contact in Outreach"); }
      else { c.stage = lastStage(c); c.optedOut = false; addEvent(c, "Compliance", "Contact allowed again in Outreach"); }
      c.updatedAt = new Date().toISOString();
    }
    if (!save()) load();
    else if (!on) hit.forEach(c => window.OmniWhatsAppInbox?.liftOptOut?.(c.id));
    render();
    return hit.length;
  }

  // ---- Follow-ups ----
  const followUpDue = c => Boolean(followDay(c)) && !c.optedOut && followDay(c) <= today();
  function dueFollowUps() {
    return contacts.filter(followUpDue).sort((a, b) => followDay(a).localeCompare(followDay(b)))
      .map(c => ({ id: c.id, name: c.name, date: followDay(c), note: c.followUpNote }));
  }

  // ---- Possible duplicates ----
  const plainName = v => String(v || "").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, "");
  function duplicateIndex() {
    const groups = new Map(), put = (key, why, c) => { if (key) groups.set(key, [...(groups.get(key) || []), [c, why]]); };
    for (const c of contacts) {
      put(norm(c.email) && "e|" + norm(c.email), "same email", c);
      const digits = phoneDigits(c.phone).replace(/^0/, "");
      put(digits.length >= 7 && "p|" + digits.slice(-9), "same phone number", c);
      put(norm(c.handle) && "h|" + norm(c.handle), "same handle", c);
      // A name is no proof, so two people with one name are never joined by the app. It only offers the merge.
      const name = plainName(c.name), handle = plainName(c.handle);
      put(name.length >= 2 && !["contact", "unknown", "customer", "client"].includes(name) && "n|" + name, "same name", c);
      if (handle !== name) put(handle.length >= 5 && "n|" + handle, "same name", c);
    }
    const out = new Map();
    for (const rows of groups.values()) {
      if (rows.length < 2) continue;
      for (const [c, why] of rows) for (const [d] of rows) {
        if (c === d || list(c.notDuplicateOf).includes(d.id) || list(d.notDuplicateOf).includes(c.id)) continue;
        const mine = out.get(c.id) || new Map();
        if (!mine.has(d.id)) mine.set(d.id, why);
        out.set(c.id, mine);
      }
    }
    return out;
  }

  const MERGE_FIELDS = [["name", "Name"], ["person", "Person or company"], ["handle", "Handle"], ["channel", "Channel"], ["email", "Email"], ["phone", "Phone"], ["website", "Website"],
    ["profileUrl", "Profile link"], ["stage", "Stage"], ["dealValue", "Deal value"], ["owner", "Owner"], ["followUpAt", "Next follow-up"], ["followUpNote", "Follow-up note"],
    ["funnelName", "Funnel"], ["utmSource", "UTM source"], ["utmCampaign", "UTM campaign"]];
  const mergeText = (k, v) => k === "stage" ? stageInfo(v).label : k === "dealValue" ? (v === null ? "" : Number(v).toLocaleString("en-US")) : k === "followUpAt" ? (isDay(v) ? dayText(v) : fmtDate(v)) : String(v ?? "");

  // Puts two entries of one person together. Nothing is dropped: the email, phone and handle that were not picked are kept as old details.
  function mergeContacts(keepId, dropId, picks = {}) {
    let before;
    try { load(true, raw => { before = raw; }); } catch { return null; }
    const a = get(keepId), b = get(dropId);
    if (!a || !b || a === b) return null;
    for (const c of [a, b]) if (c.followUpDone) { c.followUpAt = ""; c.followUpNote = ""; c.followUpDone = false; }
    const old = { emails: [], phones: [], handles: [], names: [] }, was = clone(a);
    for (const c of [a, b]) {
      for (const k of Object.keys(old)) old[k].push(...list(c.aliases?.[k]));
      if (c.email) old.emails.push(c.email);
      if (c.phone) old.phones.push(c.phone);
      if (c.handle) old.handles.push(contactChannelKey(c.channel) + "|" + norm(c.handle));
      if (c.name) old.names.push(norm(c.channel) + "|" + norm(c.name));
    }
    for (const [k] of MERGE_FIELDS) {
      const empty = v => v === "" || v === null || v === undefined;
      if (k !== "stage" && (picks[k] === "b" || (picks[k] !== "a" && empty(a[k])))) a[k] = b[k];
      if (k === "stage" && picks[k] === "b") a.stage = b.stage;
    }
    // A yes to WhatsApp broadcasts belongs to the number it was given for.
    const agreed = [was, b].find(c => c.waConsent && c.phone && samePhone(phoneDigits(c.phone), phoneDigits(a.phone)));
    if (agreed) a.waConsent = agreed.waConsent; else delete a.waConsent;
    a.lostReason = a.stage === "lost" ? a.lostReason || b.lostReason : "";
    // The amount and its currency always travel together.
    if (a.dealValue !== null && (a.dealValue !== was.dealValue || was.dealValue === null)) a.currency = currencyOf(b);
    a.custom = { ...customOf(b), ...Object.fromEntries(Object.entries(customOf(a)).filter(([, v]) => v !== "")) };
    a.tasks = [...list(a.tasks), ...list(b.tasks)].slice(0, 50);
    const other = picks.followUpAt === "b" || picks.followUpNote === "b" ? was : b;
    if (followDay(was) && followDay(b) && (followDay(was) !== followDay(b) || was.followUpNote !== b.followUpNote)) addStep(a, other.followUpNote, followDay(other));
    if (!a.funnelId || norm(a.funnelName) === norm(b.funnelName)) a.funnelId = a.funnelId || (norm(a.funnelName) === norm(b.funnelName) ? b.funnelId : "") || "";
    if (a.optedOut || b.optedOut) { a.optedOut = true; a.stage = "opted_out"; } else a.optedOut = a.stage === "opted_out";
    if (picks.funnelName === "b") a.funnelId = b.funnelId;
    a.funnelIds = moreFunnels([...list(a.funnelIds), ...list(b.funnelIds), was.funnelId, b.funnelId], a.funnelId);
    a.adsConsent = window.OmniAdExtras?.mergeConsent(a, b) || a.adsConsent;
    if (!a.adsConsent) delete a.adsConsent;
    a.tags = [...new Set([...list(a.tags), ...list(b.tags)])];
    [b.source, ...list(b.sources)].forEach(x => addSource(a, x));
    a.aliases = Object.fromEntries(Object.entries(old).map(([k, v]) => [k, [...new Set(v)].slice(0, 20)]));
    a.notDuplicateOf = [...new Set([...list(a.notDuplicateOf), ...list(b.notDuplicateOf)])];
    a.createdAt = [a.createdAt, b.createdAt].sort()[0];
    a.timeline = [{ at: new Date().toISOString(), source: "Details", text: "Merged with " + b.name }, ...[...list(a.timeline), ...list(b.timeline)].sort((x, y) => String(y.at).localeCompare(String(x.at)))].slice(0, 100);
    a.updatedAt = new Date().toISOString();
    contacts = contacts.filter(c => c !== b);
    if (!save()) { load(); render(); return null; }
    const moved = typeof relinkOutreachContact === "function" ? relinkOutreachContact(b.id, a.id) : [];
    const unstop = a.optedOut ? stopOutreach([a]) : () => {}; // one of them asked for no contact, so Outreach has to know it too
    drafts.delete(a.id);
    drafts.delete(b.id);
    selectedId = a.id;
    const back = undoTo(before);
    render();
    return { contact: a, undo() { if (back()) { unstop(); if (moved.length) relinkOutreachContact(a.id, b.id, moved); } } };
  }

  function syncFromWorkspace() {
    const rootEl = $("crm-mounted");
    rootEl?.setAttribute("aria-busy", "true");
    try {
      load();
      const beforeSync = localStorage.getItem(KEY);
      let imported = 0;
    let scanned = 0;
    let optOutSet = new Set();
    try {
      const rawOpt = JSON.parse(localStorage.getItem("sm-outreach-opt-outs") || "[]");
      if (Array.isArray(rawOpt)) {
        optOutSet = new Set(rawOpt.map(x => norm(typeof x === "string" ? x : x?.brand)).filter(Boolean));
      }
    } catch {
      // Without this list a brand that said no would come in as someone to write to.
      notify("The list of brands that said no could not be read. Nothing was added.");
      return;
    }
    let unread = false;

    try {
      const out = JSON.parse(localStorage.getItem("sm-outreach") || "[]");
      if (Array.isArray(out)) {
        for (const o of out) {
          if (!o || !o.brand) continue;
          scanned++;
          // Nobody wrote to these brands yet, so they are not people we know.
          if (o.status === "todo") { scanned--; continue; }
          // Moved over by hand already, with its real dates.
          if (o.contact_id && get(o.contact_id)) continue;
          const before = contacts.length;
          const isDnc = optOutSet.has(norm(o.brand));
          const issueText = o.website_issue || o.issue || "";
          const fromAccount = o.from_account || o.from || "";
          upsert({
            name: o.brand,
            handle: String(o.brand).startsWith("@") ? o.brand : "",
            channel: "Instagram",
            source: "Brand outreach",
            stage: isDnc ? "opted_out" : (o.status === "replied" ? "qualified" : "lead"),
            optedOut: isDnc,
            dealValue: o.dealValue ?? o.value ?? null,
            utmSource: o.utmSource || o.utm_source || "outreach",
            utmCampaign: o.utmCampaign || o.utm_campaign || (fromAccount ? "outreach-" + norm(fromAccount) : ""),
            funnelName: o.funnelName || o.funnel_name || "",
            tags: ["outreach", o.status || "sent"],
            email: o.email || "", phone: o.phone || "", person: o.person || "", website: o.website || "", profileUrl: o.profile_url || "",
            note: "Outreach (" + (o.status || "sent") + ")" + (issueText ? ": " + issueText : ""), noteAt: o.statusDate || o.date || "", ref: "outreach:" + o.id + ":sync"
          }, { silent: true, skipLoad: true, dedupeTimeline: true });
          if (contacts.length > before) imported++;
        }
      }
    } catch { unread = true; }

    try {
      const inb = JSON.parse(localStorage.getItem("sm-inbox") || "[]");
      if (Array.isArray(inb)) {
        for (const m of inb) {
          if (!m || !m.sender) continue;
          scanned++;
          const before = contacts.length;
          const isComment = m.kind === "comment" || m.message_type === "comment";
          upsert({
            name: m.sender,
            handle: handleIn(m.sender, m.platform),
            channel: m.platform || "Instagram",
            source: isComment ? "Comments" : "Messages",
            stage: "lead",
            utmSource: m.utmSource || m.utm_source || norm(m.platform || "instagram"),
            utmCampaign: m.utmCampaign || m.utm_campaign || "",
            funnelName: m.funnelName || m.funnel_name || "",
            tags: ["inbox", isComment ? "comment" : "dm"],
            note: (isComment ? "Comment: " : "DM: ") + String(m.message || "").slice(0, 180), noteAt: m.received_at || "", ref: "inbox:" + m.id
          }, { silent: true, skipLoad: true, dedupeTimeline: true });
          if (contacts.length > before) imported++;
        }
      }
    } catch { unread = true; }

      // WhatsApp's browser-local store is never a CRM source.
      if (!scanned) {
        render();
        notify(unread ? "Outreach or Messages could not be read in this browser" : "Nothing in Outreach, Messages or Comments to sync yet");
        return;
      }
      if (!save()) {
        load();
        render();
        setImportStatus("Could not save synced contacts. Check browser storage and try again.", true);
        return;
      }
      render();
      setImportStatus("");
      if (imported) notify(count(imported, "new contact", "new contacts") + " added from Outreach, Messages and Comments", undoTo(beforeSync));
      else notify("Everything from Outreach, Messages and Comments is already in Contacts");
    } finally {
      rootEl?.removeAttribute("aria-busy");
    }
  }

  // ---- Small parts of the page ----
  const DOTS = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true" focusable="false"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg>';
  const face = (name, channel, size = "") => {
    const mark = /email|phone|website/i.test(channel || "") ? "" : channel;
    return typeof faceChip === "function" ? faceChip(name, mark, size) : typeof avaChip === "function" ? avaChip(name) : "";
  };
  // "23 Dec", with the year only when it is another one.
  const shortDay = v => {
    const day = String(v || "").slice(0, 10), t = isDay(v) ? new Date(day + "T00:00:00Z") : new Date(v || NaN);
    if (Number.isNaN(t.getTime())) return "";
    const zone = isDay(v) ? { timeZone: "UTC" } : {}, year = String(t.getUTCFullYear()) === today().slice(0, 4) ? {} : { year: "numeric" };
    return t.toLocaleDateString("en-GB", { day: "numeric", month: "short", ...year, ...zone });
  };
  const nearDay = day => day === today() ? "today" : day === addDays(today(), 1) ? "tomorrow" : shortDay(day);
  const stageMark = c => `<span class="v-status crm-stage" data-stage="${escH(c.stage)}">${escH(stageInfo(c.stage).label)}</span>`;

  // ---- Where contacts come from ----
  const wayName = id => { const w = WAYS.find(x => x.id === id); return w ? w.short || w.label : "Another place"; };
  // Which way a saved source belongs to. The guide, the filter and the labels all use this one rule.
  function wayOf(source, c) {
    const s = norm(source);
    if (/outreach/.test(s)) return "outreach";
    if (/^whatsapp/.test(s)) return "whatsapp";
    if (/comment/.test(s)) return "comments";
    if (/^(messages?|inbox|manual inbox|dm|ai dm)\b/.test(s)) return "messages";
    if (/^(csv|phone file|phone contacts)/.test(s)) return "file";
    if (/^pasted/.test(s)) return "paste";
    if (/^(manual|manual entry|workspace)$/.test(s)) return "hand";
    if (s.includes("›") || (c && (c.channel === "Website / Funnel" || (c.funnelName && s === norm(c.funnelName))))) return "funnel";
    return "other";
  }
  function waysOf(c) {
    const ways = new Set(list(c.sources).map(s => wayOf(s, c)));
    if (c.utmCampaign && !/^outreach-/i.test(c.utmCampaign) && norm(c.utmSource) !== "outreach") ways.add("campaign");
    return ways;
  }

  // People a page of this app already knows, each once, with their newest message.
  function peopleIn(way) {
    const map = new Map();
    const put = (key, p) => { const had = map.get(key); if (!had || String(p.noteAt).slice(0, 19) > String(had.noteAt).slice(0, 19)) map.set(key, { ...p, tags: [...new Set([...p.tags, ...list(had?.tags)])] }); };
    if (way === "messages" || way === "comments") {
      for (const x of inboxRows()) {
        const name = String(x?.sender || "").trim(), comment = x?.kind === "comment";
        if (!name || comment !== (way === "comments")) continue;
        put(contactChannelKey(x.platform) + "|" + norm(name), {
          name, handle: handleIn(name, x.platform), channel: x.platform || "Instagram", source: comment ? "Comments" : "Messages", sources: comment && x.dm_sent ? ["Comment to DM"] : [],
          utmSource: norm(x.platform || "instagram"), tags: ["inbox", comment ? "comment" : "dm"], note: (comment ? "Comment: " : "DM: ") + String(x.message || "").slice(0, 180), noteAt: x.received_at || "", ref: "inbox:" + x.id
        });
      }
    } else if (way === "whatsapp") {
      for (const t of whatsappChats()) {
        const last = list(t.messages).filter(m => m?.direction === "inbound").sort((a, b) => String(b.timestamp || "").localeCompare(String(a.timestamp || "")))[0];
        put(t.id, { name: t.displayName || t.phone, phone: t.phone, channel: "WhatsApp Business", source: "WhatsApp Inbox", utmSource: "whatsapp", tags: ["whatsapp"], optedOut: Boolean(t.optedOut),
          note: last?.body ? "WhatsApp: " + String(last.body).slice(0, 180) : "Added from a WhatsApp chat", noteAt: last?.timestamp || t.lastMessageAt || "", ref: "wa:" + t.id });
      }
    } else if (way === "outreach") {
      // Nobody wrote to a brand that is still "to do", so it is not a person we know yet.
      for (const o of typeof outreach !== "undefined" && Array.isArray(outreach) ? outreach : []) {
        if (!o?.brand || o.status === "todo") continue;
        const brand = String(o.brand);
        put("o" + o.id, { outreachId: o.id, name: brand, handle: brand.startsWith("@") ? brand : "", channel: "Instagram", email: o.email || "", phone: o.phone || "", source: "Brand outreach", tags: ["outreach"],
          optedOut: typeof outStopped === "function" && outStopped(brand), note: o.reply ? "Replied: " + String(o.reply).slice(0, 180) : typeof outWord === "function" && outWord(o) || "Message sent", noteAt: o.statusDate || o.date || "", linked: Boolean(o.contact_id && get(o.contact_id)) });
      }
    }
    return [...map.values()].sort((a, b) => String(b.noteAt).localeCompare(String(a.noteAt)));
  }
  const waitingIn = (way, find = createFinder()) => peopleIn(way).filter(p => !p.linked && !find(p));

  // Adds the picked people in one save. Someone already saved gets only what was missing.
  function addPeople(people, tag = "") {
    let before;
    try { load(true, raw => { before = raw; }); } catch { notify("Your contact list could not be read. Reload the page and try again"); return null; }
    const links = [], first = [], stops = [];
    let added = 0, joined = 0, full = 0;
    for (const { outreachId, linked, alsoPhones, alsoEmails, ...p } of people) {
      const known = findExisting(p);
      if (!known && contacts.length >= MAX_CONTACTS) { full++; continue; }
      const o = outreachId !== undefined && outreach.find(x => x.id === outreachId);
      const c = o ? saveFromOutreach(o, { batch: true })?.contact : upsert(p, { silent: true, skipLoad: true, dedupeTimeline: true });
      if (!c) { full++; continue; }
      if (tag && !list(c.tags).some(t => norm(t) === norm(tag))) c.tags = [...list(c.tags), tag];
      keepSpares(c, alsoPhones, alsoEmails);
      if (o && o.contact_id !== c.id) links.push([o, o.contact_id, c.id]);
      if (c.optedOut) stops.push(c);
      if (known) joined++; else { added++; first.push(c.id); }
    }
    if (!added && !joined) { load(); notify(full ? "Contacts is full. It holds up to 2,000 people" : "Nobody was added"); return null; }
    if (!save()) { load(); render(); return null; }
    if (links.length) { links.forEach(([o, , id]) => { o.contact_id = id; }); store.set("sm-outreach", outreach); }
    const back = undoTo(before), unstop = stopOutreach(stops);
    selectedId = first[0] || selectedId;
    render();
    notify([added && count(added, "person", "people") + " added to Contacts", joined && joined + " already there, missing details filled in", full && full + " left out, Contacts is full"].filter(Boolean).join(". "), () => {
      if (!back()) return;
      unstop();
      if (!links.length) return;
      links.forEach(([o, was]) => { if (was === undefined) delete o.contact_id; else o.contact_id = was; });
      store.set("sm-outreach", outreach);
    });
    return { added, joined, full };
  }

  // A second number or address stays with the contact as an old detail, so that person is recognised by it too.
  function keepSpares(c, phones, emails) {
    if (!list(phones).length && !list(emails).length) return;
    const old = { emails: [], phones: [], handles: [], names: [], ...c.aliases };
    if (!c.phone && phones?.length) c.phone = phones[0];
    if (!c.email && emails?.length) c.email = emails[0];
    old.phones = [...new Set([...list(old.phones), ...list(phones).filter(x => !samePhone(phoneDigits(x), phoneDigits(c.phone)))])].slice(0, 20);
    old.emails = [...new Set([...list(old.emails), ...list(emails).filter(x => norm(x) !== norm(c.email))])].slice(0, 20);
    c.aliases = old;
  }

  // Messages and comments are found by name, so the old name and handle stay known after a change.
  function keepOldNames(c, next) {
    const channel = norm(c.channel) !== norm(next.channel), old = { emails: [], phones: [], handles: [], names: [], ...c.aliases };
    const put = (k, key) => { old[k] = [...new Set([key, ...list(old[k])])].slice(0, 20); c.aliases = old; };
    if (c.handle && (channel || norm(c.handle) !== norm(next.handle))) put("handles", contactChannelKey(c.channel) + "|" + norm(c.handle));
    if (c.name && (channel || norm(c.name) !== norm(next.name))) put("names", norm(c.channel) + "|" + norm(c.name));
  }

  // One list with a tick for each person, for every way in that brings more than one.
  function openPicker({ title, intro, people, page = "", key = "crm-pick" }) {
    if (typeof openSidePanel !== "function") return;
    const find = createFinder(), rows = people.map(p => ({ p, known: p.linked || find(p) }));
    rows.sort((a, b) => Boolean(a.known) - Boolean(b.known));
    const on = new Set(rows.filter(r => !r.known && !r.p.optedOut)), fresh = rows.filter(r => !r.known).length;
    openSidePanel(title, `
      <p class="sub">${escH(intro)}</p>
      <div class="crm-pick-tools"><input type="search" id="crm-pick-search" placeholder="Search this list" aria-label="Search this list"${rows.length > 6 ? "" : " hidden"}>
        <label class="crm-check"><input type="checkbox" id="crm-pick-all"><span>Everyone</span></label></div>
      <ul class="crm-picklist" id="crm-pick-list"></ul>
      <div class="crm-pick-tag"><label class="flabel" for="crm-pick-tag">Tag for everyone you add, if you like</label><input id="crm-pick-tag" maxlength="40" placeholder="expo-december"></div>
      <div class="crm-panel-foot"><button type="button" class="btn" id="crm-pick-go"></button>${page ? `<button type="button" class="ghost" id="crm-pick-page">${escH(WAYS.find(w => w.id === page)?.open || "")}</button>` : '<button type="button" class="ghost" data-side-close>Cancel</button>'}</div>`, { key });
    const seen = () => { const q = $("crm-pick-search").value.trim().toLowerCase(); return q ? rows.filter(({ p }) => [p.name, p.handle, p.phone, p.email, p.person, p.note].join(" ").toLowerCase().includes(q)) : rows; };
    const foot = () => {
      const go = $("crm-pick-go"), shown = seen();
      go.disabled = !on.size;
      go.textContent = on.size ? "Add " + count(on.size, "person", "people") : "Add people";
      $("crm-pick-all").checked = shown.length > 0 && shown.every(r => on.has(r));
      $("crm-pick-all").indeterminate = !$("crm-pick-all").checked && shown.some(r => on.has(r));
    };
    const paint = () => {
      const shown = seen();
      $("crm-pick-list").innerHTML = shown.slice(0, 300).map(r => {
        const p = r.p, note = /^(Imported|Added|Pasted)/.test(p.note || "") ? "" : p.note;
        return `<li><label class="crm-pickrow"><input type="checkbox" data-i="${rows.indexOf(r)}"${on.has(r) ? " checked" : ""}>${face(p.name, p.channel, "s")}<span class="v-row-main"><b>${escH(p.name)}</b><span class="v-meta">${escH([p.handle !== p.name && p.handle, p.phone, p.email].filter(Boolean).join(" · ") || note || p.person || p.channel)}</span>
          ${r.known || p.optedOut ? `<span class="v-meta">${r.known ? "Already in Contacts. Only missing details are filled in" : "Asked not to be contacted. They are saved as opted out"}</span>` : ""}</span>${p.noteAt ? `<span class="v-meta">${escH(shortDay(p.noteAt))}</span>` : ""}</label></li>`;
      }).join("") + (shown.length > 300 ? `<li class="v-meta">And ${shown.length - 300} more. Search to see them.</li>` : "") || '<li class="v-meta">Nobody in this list matches.</li>';
      foot();
    };
    paint();
    $("crm-pick-search").addEventListener("input", paint);
    $("crm-pick-list").addEventListener("change", e => { const r = rows[Number(e.target.dataset.i)]; if (!r) return; if (e.target.checked) on.add(r); else on.delete(r); foot(); });
    $("crm-pick-all").addEventListener("change", e => { const tick = e.target.checked; seen().forEach(r => { if (tick) on.add(r); else on.delete(r); }); paint(); });
    $("crm-pick-page")?.addEventListener("click", async () => { await closeSidePanel(true); openSection(WAYS.find(w => w.id === page).page); });
    $("crm-pick-go").addEventListener("click", async () => {
      const tag = $("crm-pick-tag").value.trim().replace(/,/g, " "), chosen = rows.filter(r => on.has(r)).map(r => r.p);
      await closeSidePanel(true);
      addPeople(chosen, tag);
    });
    if (!fresh && rows.length) $("crm-pick-go").disabled = !on.size;
  }

  // Phones, Google Contacts and Outlook export people as a .vcf file.
  function vcardPeople(text) {
    const lines = String(text || "").replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").replace(/\n[ \t]/g, "").split("\n"), out = [];
    const plain = v => v.replace(/\\n/gi, "\n").replace(/\\([,;:\\])/g, "$1").trim();
    const parts = v => v.split(/(?<!\\);/).map(plain);
    let card = null;
    for (let i = 0; i < lines.length; i++) {
      let line = lines[i];
      const quoted = /^[^:]*QUOTED-PRINTABLE/i.test(line);
      if (quoted) while (/=$/.test(line) && i + 1 < lines.length) line = line.slice(0, -1) + lines[++i];
      const m = /^(?:[\w-]+\.)?([\w-]+)((?:;[^:]*)?):([\s\S]*)$/.exec(line);
      if (!m) continue;
      const key = m[1].toUpperCase(), param = m[2].toLowerCase();
      let value = m[3];
      if (quoted) {
        const bytes = [];
        for (let k = 0; k < value.length; k++) { const hex = value[k] === "=" ? parseInt(value.slice(k + 1, k + 3), 16) : NaN; if (Number.isNaN(hex)) bytes.push(...new TextEncoder().encode(value[k])); else { bytes.push(hex); k += 2; } }
        try { value = new TextDecoder(/charset=([\w-]+)/.exec(param)?.[1] || "utf-8").decode(new Uint8Array(bytes)); } catch { value = new TextDecoder().decode(new Uint8Array(bytes)); }
      }
      if (key === "BEGIN") { card = { phones: [], emails: [], tags: [] }; continue; }
      if (!card) continue;
      if (key === "FN") card.name = plain(value);
      else if (key === "N") { const [last, first, middle] = parts(value); card.n = [first, middle, last].filter(Boolean).join(" "); }
      else if (key === "ORG") card.org = parts(value)[0];
      else if (key === "TITLE") card.title = plain(value);
      else if (key === "TEL") { const wa = /waid=(\d{7,15})/.exec(param)?.[1], phone = wa ? "+" + wa : plain(value).replace(/^tel:/i, ""); if (phoneDigits(phone).length >= 5) card.phones.push([wa ? 0 : /cell|mobile|iphone|pref/.test(param) ? 1 : 2, phone]); }
      else if (key === "EMAIL") { const email = plain(value).replace(/^mailto:/i, ""); if (email && emailOk(email)) card.emails.push(email); }
      else if (key === "NOTE") card.note = plain(value).slice(0, 2000);
      else if (key === "URL" || key === "X-SOCIALPROFILE") { const link = readPerson(plain(value)); if (link.handle && !card.handle) Object.assign(card, { handle: link.handle, channel: link.channel, profileUrl: link.profileUrl }); else if (key === "URL" && !card.website) card.website = webUrl(plain(value)); }
      else if (key === "CATEGORIES") card.tags.push(...value.split(",").map(plain).filter(t => t && !/^mycontacts$/i.test(t)));
      else if (key === "END") {
        const phones = [...new Map(card.phones.sort((a, b) => a[0] - b[0]).map(x => [phoneDigits(x[1]), x[1]])).values()], [email = "", ...alsoEmails] = [...new Set(card.emails)], [phone = "", ...alsoPhones] = phones;
        const name = card.name || card.n || card.org || card.handle || email || phone;
        if (name) out.push({ name, person: card.org && card.org !== name ? card.org : "", phone, email, alsoPhones, alsoEmails, handle: card.handle || "", channel: card.channel || (phone ? "WhatsApp Business" : "Email"), profileUrl: card.profileUrl || "", website: card.website || "",
          source: "Phone file", tags: card.tags, note: [card.title, card.note].filter(Boolean).join(". ") || "Imported from a phone file" });
        card = null;
      }
    }
    return out;
  }

  // Finds the email, number, @handle and profile link in one piece of text. What is left over is the name.
  const PROFILE_HOSTS = [["Instagram", "instagram\\.com/@?([\\w.]+)"], ["TikTok", "tiktok\\.com/@([\\w.]+)"], ["YouTube", "youtube\\.com/@([\\w.-]+)"], ["LinkedIn Profile", "linkedin\\.com/(?:in|company)/([\\w%-]+)"],
    ["Threads", "threads\\.(?:net|com)/@([\\w.]+)"], ["X (Twitter)", "(?:x|twitter)\\.com/(\\w+)"], ["Facebook Page", "(?:facebook|fb)\\.com/([\\w.-]+)"]]
    .map(([channel, path]) => [channel, new RegExp("(?<![\\w.-])(?:https?://)?(?:[\\w-]+\\.)*" + path + "/?(?:\\?\\S*)?", "i")]);
  const NOT_A_NAME = /^(p|reel|reels|stories|explore|watch|share|groups|events|home|profile\.php)$/i;
  function readPerson(text, atChannel = "Instagram") {
    const p = { name: "", email: "", phone: "", handle: "", channel: "", profileUrl: "", website: "" };
    let rest = " " + text + " ";
    const take = (re, fn) => { rest = rest.replace(re, (...m) => fn(m) === false ? m[0] : " "); };
    take(/(?:https?:\/\/)?(?:api\.whatsapp\.com\/send\/?\?phone=|wa\.me\/)\+?(\d{7,15})\S*/i, m => { p.phone = "+" + m[1]; });
    for (const [channel, re] of PROFILE_HOSTS) if (!p.handle) take(re, m => {
      if (NOT_A_NAME.test(m[1])) return false;
      p.handle = "@" + m[1]; p.channel = channel; p.profileUrl = webUrl(/^https?:/i.test(m[0]) ? m[0] : "https://" + m[0]);
    });
    take(/<?([^\s@<>"',;:()]+@[^\s@<>"',;:()]+\.[^\s@<>"',;:().]{2,})>?/, m => { p.email = m[1]; });
    take(/https?:\/\/\S+/i, m => { p.website = webUrl(m[0]); });
    take(/\+?\(?\d[\d\s().\/-]{5,}\d/, m => { const n = phoneDigits(m[0]).length; if (n < 7 || n > 15 || p.phone || isDay(m[0].trim())) return false; p.phone = m[0].trim(); });
    if (!p.handle) take(/(^|[\s(,;])@([\w.]{2,40})/, m => { p.handle = "@" + m[2].replace(/\.$/, ""); p.channel = atChannel; });
    const left = rest.split(/[\t|,;]|\s[-–—:]\s|\n/).map(x => x.replace(/^[\s"'(:–—-]+|[\s"'):–—-]+$/g, "").trim()).filter(x => /[\p{L}\p{N}]/u.test(x));
    p.name = left[0] || "";
    p.more = left.slice(1).join(", ");
    p.channel = p.channel || (p.phone ? "WhatsApp Business" : p.email ? "Email" : "Instagram");
    return p;
  }
  function pastedPeople(text, atChannel) {
    const known = p => p.email || p.phone || p.handle, out = [];
    for (const line of String(text || "").split(/\r?\n/)) {
      const clean = line.replace(/^\s*(?:[-*•–]|\d{1,3}[.)])\s+/, "").trim();
      if (!clean) continue;
      // "a@x.com, b@y.com" on one line is several people. "Sara, 0300 1234567" is one.
      const bits = clean.split(/[,;]\s*/).filter(Boolean), each = bits.map(b => readPerson(b, atChannel));
      for (const p of bits.length > 1 && each.every(known) && each.some((x, i) => i && ((x.email && each[0].email) || (x.phone && each[0].phone) || (x.handle && each[0].handle))) ? each : [readPerson(clean, atChannel)]) {
        if (!p.name && !known(p)) continue;
        const { more, ...rest } = p;
        out.push({ ...rest, name: p.name || p.handle || p.email || p.phone, source: "Pasted list", tags: [], note: more || "Added from a pasted list" });
      }
    }
    return out;
  }

  function openPaste() {
    if (typeof openSidePanel !== "function") return;
    openSidePanel("Paste a list", `
      <p class="sub">One person on each line: a name, phone, email, @handle or profile link. Rows from a sheet work too.</p>
      <label class="flabel" for="crm-paste-text">Your list</label>
      <textarea id="crm-paste-text" rows="10" placeholder="Amina Khan, +92 300 5550192&#10;@kolachicoffee&#10;hello@brightcafe.pk"></textarea>
      <div><label class="flabel" for="crm-paste-channel">Names with @ belong to</label><select id="crm-paste-channel">${CHANNELS.filter(x => !/whatsapp|website|email/i.test(x)).map(x => `<option>${escH(x)}</option>`).join("")}</select></div>
      <p class="hintline" id="crm-paste-found" role="status"></p>
      <div class="crm-panel-foot"><button type="button" class="btn" id="crm-paste-go" disabled>Check the list</button><button type="button" class="ghost" data-side-close>Cancel</button></div>`, { key: "crm-paste", isDirty: () => Boolean($("crm-paste-text")?.value.trim()) });
    const box = $("crm-paste-text"), read = () => pastedPeople(box.value, $("crm-paste-channel").value);
    // A copied sheet with a head row goes through the same column check as a file.
    const table = () => { const rows = parseCsv(box.value); return rows.length > 1 && rows[0].length > 1 && csvColumns(rows[0]).filter(Boolean).length > 1 && !rows[0].some(x => /@\w|\d{5}/.test(x)) ? rows.length - 1 : 0; };
    const check = () => { const n = table() || read().length; $("crm-paste-go").disabled = !n; $("crm-paste-found").textContent = !box.value.trim() ? "" : n ? count(n, "person", "people") + " found" : "No name, number, email or @handle found yet"; };
    box.addEventListener("input", check);
    $("crm-paste-channel").addEventListener("change", check);
    $("crm-paste-go").addEventListener("click", () => {
      const text = box.value;
      if (table()) { let before; try { before = localStorage.getItem(KEY); } catch {} return previewImport(text, before, "Your list"); }
      openPicker({ title: "Paste a list", intro: "Check who was found. Untick anyone you do not want.", people: read() });
    });
    box.focus();
  }

  // Chrome on Android can hand over people from the phone itself, picked by the owner in the phone's own list.
  const phonePicker = () => typeof navigator !== "undefined" && typeof navigator.contacts?.select === "function";
  async function pickFromPhone() {
    try {
      const rows = await navigator.contacts.select(["name", "tel", "email"], { multiple: true });
      if (!rows?.length) return;
      openPicker({ title: "People from this phone", intro: "Check the people you picked, then add them.", people: rows.map(r => {
        const [phone = "", ...alsoPhones] = list(r.tel), [email = "", ...alsoEmails] = list(r.email);
        return { name: list(r.name)[0] || email || phone, phone, email, alsoPhones, alsoEmails, channel: phone ? "WhatsApp Business" : "Email", source: "Phone contacts", tags: [], note: "Added from phone contacts" };
      }).filter(p => p.name) });
    } catch { notify("The phone did not share any contacts"); }
  }

  let toggleAdd = () => {};
  function useWay(id) {
    const way = WAYS.find(w => w.id === id);
    if (id === "phone") return void pickFromPhone();
    if (id === "hand") return toggleAdd(true);
    if (id === "paste") return openPaste();
    if (id === "file" || (id === "funnel" && savedFunnels().length)) { importTo = id === "funnel" ? savedFunnels()[0].id : null; return $("crm-import-file")?.click(); }
    const people = way?.people ? waitingIn(id) : [];
    if (people.length) return openPicker({ title: "Add from " + way.label, intro: "These people are in " + way.label + " but not in Contacts yet. Their last message comes along.", people, page: id });
    if (way?.page && typeof openSection === "function") openSection(way.page);
  }
  // Shows only the people who came one way.
  function showWay(id) {
    clearFilters(false);
    if ($("crm-source-filter")) $("crm-source-filter").value = id;
    detailOpen = false;
    listLimit = 200;
    render();
    $("crm-count")?.scrollIntoView({ block: "center" });
    ($("crm-chips")?.querySelector("button") || $("crm-search"))?.focus({ preventScroll: true });
  }

  function renderGuide() {
    const box = $("crm-sources"), toggle = $("crm-guide-btn"), open = guideOpen || !contacts.length;
    if (!box) return;
    toggle?.setAttribute("aria-expanded", String(open));
    if (toggle) toggle.hidden = !contacts.length;
    $("crm-select-btn").hidden = !contacts.length;
    box.hidden = !open;
    if (!open) { box.innerHTML = ""; return; }
    // With no contacts yet the ways in are the page itself, so they stand under the empty list.
    const before = contacts.length ? $("crm-import-status") : $("crm-workspace");
    if (before.nextElementSibling !== box) before.after(box);
    const found = {}, find = createFinder();
    for (const c of contacts) for (const w of waysOf(c)) found[w] = (found[w] || 0) + 1;
    const online = typeof backend !== "undefined" && backend.token && !window.OmniWhatsAppInbox?.onDevice?.();
    const fold = !contacts.length;
    if (fold && box.querySelector("details")) moreWays = box.querySelector("details").open;
    box.innerHTML = `${fold ? `<details class="crm-more-ways"${moreWays ? " open" : ""}><summary id="crm-sources-title">More ways to add people</summary>` : '<div class="crm-ways-head"><h2 id="crm-sources-title">Where contacts come from</h2><button type="button" class="plain" id="crm-guide-close">Close</button></div>'}
      <ul class="crm-ways">${WAYS.map(w => {
        const n = found[w.id] || 0, wait = w.people ? waitingIn(w.id, find).length : 0;
        const how = w.id === "whatsapp" && online ? "Your chats are on your server. Open a chat there and save the person from it." : w.how;
        const act = wait ? "Add " + count(wait, "person", "people") : w.id === "funnel" && !savedFunnels().length ? "Make a funnel" : w.open;
        return `<li><span class="crm-way-ico">${ico(w.icon, 20)}</span><div><h3>${escH(w.label)}</h3><p>${escH(how)}</p>
          <div class="crm-way-acts"><button type="button" class="plain" data-crm-way="${w.id}" data-fkey="crm-way-${w.id}">${escH(act)}</button>${w.id === "file" && phonePicker() ? '<button type="button" class="plain" data-crm-way="phone">Choose from this phone</button>' : ""}
          ${n ? `<button type="button" class="plain crm-way-n" data-crm-from="${w.id}" data-fkey="crm-from-${w.id}" aria-label="Show ${escH(count(n, "contact", "contacts"))} from ${escH(w.label)}">${escH(count(n, "contact", "contacts"))}</button>` : contacts.length ? '<span class="crm-way-n">None yet</span>' : ""}</div></div></li>`;
      }).join("")}</ul>
      <p class="hintline">A person is saved once. Matching details join the contact you already have.${found.other ? ` <button type="button" class="plain" data-crm-from="other">${escH(count(found.other, "contact", "contacts"))} from another place</button>` : ""}</p>${fold ? "</details>" : ""}`;
  }

  function stageInfo(id) {
    return STAGES.find(s => s.id === id) || STAGES[0];
  }

  function fmtDate(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? "" : d.toLocaleString("en", { dateStyle: "medium", timeStyle: "short" });
  }

  // Without a place of its own a card stands by the day it was added, newest first.
  const boardPos = c => Number.isFinite(c.boardPos) ? c.boardPos : -(Date.parse(c.createdAt) || 0);
  const byBoard = (a, b) => boardPos(a) - boardPos(b);
  function putBetween(c, place) {
    const a = get(place.prev), b = get(place.next), lo = a && boardPos(a), hi = b && boardPos(b);
    if (!a && !b) return;
    if (!a) c.boardPos = hi - 1000;
    else if (!b) c.boardPos = lo + 1000;
    else if (hi - lo > 0.01) c.boardPos = (lo + hi) / 2;
    else {
      const rows = contacts.filter(x => x !== c && x.stage === c.stage).sort(byBoard), first = boardPos(rows[0]);
      rows.splice(rows.indexOf(a) + 1, 0, c);
      rows.forEach((x, i) => { x.boardPos = first + i * 1000; });
    }
  }
  async function placeCard(id, stage, place) {
    const c = get(id);
    if (!c) return;
    if (c.stage !== stage) await askMove(id, stage, "Pipeline board", place);
    else if (!$("crm-sort").value) {
      load();
      putBetween(get(id), place);
      if (!save()) load();
      render();
    }
    const card = document.querySelector(`#crm-kanban [data-crm-card="${CSS.escape(id)}"]`);
    card?.classList.add("landed");
    setTimeout(() => card?.classList.remove("landed"), 900);
  }

  function moveStage(id, nextStage, originLabel = "Pipeline", place = null) {
    const c = contacts.find(x => x.id === id);
    if (!c) return false;
    const target = normalizeStage(nextStage, nextStage === "opted_out");
    if (c.stage === target) return false;
    const wasOptedOut = Boolean(c.optedOut || c.stage === "opted_out"), out = target === "opted_out";
    const told = new Set(wasOptedOut !== out ? [out] : []);
    selectedId = c.id;
    let chat = null;
    const done = change(id, x => {
      if (out) x.stageBefore = x.stage;
      const top = contacts.filter(o => o !== x && o.stage === target).sort(byBoard)[0];
      x.stage = target;
      x.optedOut = out;
      x.lostReason = "";
      putBetween(x, place || { next: top?.id });
      if (out) addEvent(x, "Compliance", "Marked as opted out (do-not-contact)");
      else if (wasOptedOut) addEvent(x, "Compliance", "Removed opt-out and moved to " + stageInfo(target).label);
      else addEvent(x, originLabel, "Moved to " + stageInfo(target).label);
    }, x => out ? x.name + " is opted out. Message buttons and reminders are off" : "Moved " + x.name + " to " + stageInfo(target).label,
    { undo: () => { if (told.size) tellOutreach(get(id) || c, !out); chat?.(); } });
    if (!done) return false;
    if (told.size) tellOutreach(done.contact, out);
    // The chat of this person must not stay stopped when they may be contacted again.
    if (wasOptedOut && !out) chat = window.OmniWhatsAppInbox?.liftOptOut?.(id);
    return true;
  }

  // Leaving Opted out always asks, whichever control was used.
  async function askMove(id, stage, origin, place) {
    const c = get(id);
    if (!c || c.stage === stage) return false;
    if (c.optedOut && stage !== "opted_out" && typeof askConfirm === "function"
      && !(await askConfirm("Did " + c.name + " agree to hear from you again? They asked you to stop.", { okLabel: "Yes, allow contact" }))) {
      render();
      return false;
    }
    if (!moveStage(id, stage, origin, place)) return false;
    // The card on the board has no room for the question, so it is asked beside the card. The person panel has a field for it.
    if (stage === "lost" && origin === "Pipeline board") {
      const near = document.querySelector(`#crm-kanban [data-crm-grip="${CSS.escape(id)}"]`) || document.querySelector('#crm-kanban [data-crm-col="lost"]');
      if (near) void askWhyLost(near, c.name).then(why => { if (why && get(id)?.stage === "lost") sayWhyLost(id, why); });
    }
    return true;
  }

  // Gives the reason, "" for no reason, or null when the question was closed.
  const askWhyLost = (near, who) => new Promise(done => {
    let said = null;
    popMenu("crm-whymenu", "Why " + who + " was lost", '<p role="presentation">Why was it lost?</p>' + LOST.map(([v, label]) => `<button type="button" role="menuitem" data-crm-why="${v}">${label}</button>`).join("")
      + '<button type="button" role="menuitem" data-crm-why="">Leave it open</button>', near, b => { said = b.dataset.crmWhy; }, back => { if (back && near.isConnected) near.focus?.({ preventScroll: true }); done(said); });
  });
  // The reason joins the line "Moved to Lost" in the history, and Undo of that move takes both back.
  function sayWhyLost(id, why) {
    change(id, c => {
      c.lostReason = why;
      const e = list(c.timeline).find(t => /moved to lost/i.test(t?.text) && !NOTE_KINDS.includes(t.source));
      if (e) e.text = e.text.replace(/(moved to lost)(: .*)?$/i, (_, said) => said + (why ? ": " + lostText(why) : ""));
    });
  }
  const lostCounts = (rows = contacts) => {
    const n = new Map();
    for (const c of rows) if (c.stage === "lost") n.set(c.lostReason, (n.get(c.lostReason) || 0) + 1);
    return [...n].sort((a, b) => b[1] - a[1]);
  };
  const lostLine = rows => lostCounts(rows).map(([why, n]) => (lostText(why) || "No reason") + " " + n).join(", ");

  // A menu beside a control of the page. Arrows move, Escape closes and gives the keyboard back.
  function popMenu(id, label, html, near, pick, closed) {
    $(id)?.remove();
    const menu = document.createElement("div");
    menu.id = id;
    menu.className = "ad-menu-list crm-cardmenu";
    menu.setAttribute("role", "menu");
    menu.setAttribute("aria-label", label);
    menu.innerHTML = html;
    $("crm-mounted").appendChild(menu);
    const r = near.getBoundingClientRect(), w = menu.offsetWidth, h = menu.offsetHeight;
    menu.style.setProperty("left", Math.max(8, Math.min(r.right - w, innerWidth - w - 8)) + "px");
    menu.style.setProperty("top", (r.bottom + h + 8 > innerHeight ? Math.max(8, r.top - h - 4) : r.bottom + 4) + "px");
    if (typeof menuOnTop === "function" && innerWidth <= 760) menuOnTop(menu, true);
    const items = [...menu.querySelectorAll("button")];
    let over = false;
    const shut = back => { if (over) return; over = true; document.removeEventListener("pointerdown", away, true); window.removeEventListener("scroll", scrolled, true); menu.remove(); closed(back); };
    const away = e => { if (!menu.isConnected || (!menu.contains(e.target) && !near.contains(e.target))) shut(false); }, scrolled = e => { if (id === "crm-cardmenu") away(e); };
    (items.find(b => b.getAttribute("aria-checked") === "true") || items[0]).focus({ preventScroll: true });
    menu.addEventListener("click", e => { const b = e.target.closest("button"); if (b) { pick(b); shut(true); } });
    menu.addEventListener("keydown", e => {
      const i = items.indexOf(document.activeElement);
      if (e.key === "Escape" || e.key === "Tab") { e.preventDefault(); e.stopPropagation(); shut(true); }
      else if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); items[(i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length].focus(); }
    });
    document.addEventListener("pointerdown", away, true);
    window.addEventListener("scroll", scrolled, true);
    return menu;
  }

  // A press on the handle of a card shows the stages as a menu.
  function closeCardMenu(back) {
    const menu = $("crm-cardmenu");
    if (!menu) return;
    const grip = document.querySelector(`#crm-kanban [data-crm-grip="${CSS.escape(menu.dataset.id)}"]`);
    menu.remove();
    grip?.setAttribute("aria-expanded", "false");
    if (back) grip?.focus({ preventScroll: true });
  }
  function openCardMenu(grip) {
    const again = $("crm-cardmenu")?.dataset.id === grip.dataset.crmGrip;
    closeCardMenu();
    const c = get(grip.dataset.crmGrip);
    if (again || !c) return;
    let to = "";
    grip.setAttribute("aria-expanded", "true");
    const menu = popMenu("crm-cardmenu", "Move " + c.name + " to", STAGES.map(s => `<button type="button" role="menuitemradio" aria-checked="${s.id === c.stage}" data-crm-to="${s.id}"><span class="v-status crm-stage" data-stage="${s.id}">${escH(s.label)}</span>${s.id === c.stage ? ico("check") : ""}</button>`).join(""),
      grip, b => { to = b.dataset.crmTo; }, back => { grip.setAttribute("aria-expanded", "false"); if (back && grip.isConnected) grip.focus({ preventScroll: true }); if (to && to !== c.stage) void askMove(c.id, to, "Pipeline board"); });
    menu.dataset.id = c.id;
  }

  function csvEscape(value) {
    if (value === null || value === undefined) return "";
    let str = String(value);
    if (/^'?\s*[=+\-@|]|^'?[\t\r]/.test(str)) {
      str = "'" + str;
    }
    if (/[",\r\n]/.test(str)) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  }

  function savedFunnels() {
    return window.OmniSites?.listProjects?.() || [];
  }

  function funnelFilterTest(value) {
    if (!value) return null;
    if (value === "none") return c => !hasFunnel(c);
    const project = savedFunnels().find(p => "id:" + p.id === value);
    return project ? c => belongsToFunnel(c, project) : () => false;
  }

  function refreshFunnelFilter(want) {
    const select = $("crm-funnel-filter");
    if (!select) return;
    const projects = savedFunnels();
    const value = want ?? select.value;
    select.innerHTML = '<option value="">All funnels</option>'
      + projects.map(p => `<option value="id:${escH(p.id)}">${escH(p.name || "Untitled")}</option>`).join("")
      + '<option value="none">Not in a funnel</option>';
    select.value = [...select.options].some(o => o.value === value) ? value : "";
    select.hidden = !projects.length;
    if (select.parentElement?.matches?.(".crm-filter-row")) select.parentElement.hidden = !projects.length;
  }

  // Opens Contacts showing one funnel, and one stage when the funnel map sends one.
  function showFunnel(funnelId, stage = "") {
    if (typeof openSection === "function") openSection("contacts");
    if ($("crm-search")) $("crm-search").value = "";
    if ($("crm-stage-filter")) $("crm-stage-filter").value = STAGES.some(s => s.id === stage) ? stage : "";
    refreshFunnelFilter(funnelId ? "id:" + funnelId : "none");
    render();
    ($("crm-chips")?.querySelector("button") || $("crm-search"))?.focus({ preventScroll: true });
  }

  // Way in, tag and person in charge can be combined with each other and with the filters below.
  function pickedFilters({ source: way = "", tag = "", owner = "" }) {
    const tests = [];
    if (way) tests.push(way.startsWith("from:") ? c => list(c.sources).includes(way.slice(5)) : c => waysOf(c).has(way));
    if (tag) tests.push(c => list(c.tags).some(t => t.toLowerCase() === tag));
    if (owner) tests.push(owner === "none" ? c => !c.owner : c => norm(c.owner) === owner.slice(3));
    return tests;
  }
  const FILTERS = ["crm-source-filter", "crm-tag-filter", "crm-owner-filter", "crm-funnel-filter", "crm-more-filter"];
  // Every filter that is on is shown as a word that can be taken away.
  function paintChips(noneLeft) {
    const on = [...($("crm-stage-filter")?.closest?.("#crm-filter") ? ["crm-stage-filter"] : []), ...FILTERS].map(id => $(id)).filter(el => el?.value), box = $("crm-chips"), n = $("crm-filter-n");
    if (!box) return;
    n.textContent = on.length ? String(on.length) : "";
    box.hidden = !on.length || Boolean(viewOn());
    const say = { "crm-stage-filter": "", "crm-source-filter": "From ", "crm-tag-filter": "Tag: ", "crm-owner-filter": "Owner: ", "crm-funnel-filter": "", "crm-more-filter": "" };
    box.innerHTML = on.map(el => { const text = say[el.id] + el.selectedOptions[0].textContent.replace(/ \(\d+\)$/, ""); return `<button type="button" class="crm-chip" data-crm-unfilter="${el.id}" aria-label="Remove the filter ${escH(text)}">${escH(text)}${ico("close", 14)}</button>`; }).join("")
      + (on.length > 1 && !noneLeft ? '<button type="button" class="plain" data-crm-unfilter="">Clear filters</button>' : "");
  }

  // ---- Saved filters: a name, the choices, and how many match now ----
  const VIEW = { q: "crm-search", stage: "crm-stage-filter", source: "crm-source-filter", tag: "crm-tag-filter", owner: "crm-owner-filter", funnel: "crm-funnel-filter", more: "crm-more-filter", sort: "crm-sort" };
  const viewNow = () => Object.fromEntries(Object.entries(VIEW).map(([k, id]) => [k, ($(id)?.value || "").trim()]));
  const viewKey = v => Object.keys(VIEW).filter(k => k !== "sort").map(k => String(v[k] || "").toLowerCase()).join("|");
  const viewOn = () => { const now = viewKey(viewNow()); return crmPrefs().views.find(v => viewKey(v) === now); };
  const optionText = el => (el?.selectedOptions?.[0]?.textContent || "").replace(/ \(\d+\)$/, "");
  function paintViews() {
    const box = $("crm-views"), keep = $("crm-keep"), views = crmPrefs().views, on = viewOn();
    box.hidden = !views.length || !contacts.length;
    box.innerHTML = box.hidden ? "" : views.map(v => `<button type="button" class="crm-chip" data-crm-saved="${escH(v.id)}" data-fkey="crm-view-${escH(v.id)}" aria-pressed="${v.id === on?.id}">${escH(v.name)}<b>${contacts.filter(rowTest(v)).length}</b></button>`).join("");
    keep.textContent = on ? "Delete this filter" : "Save this filter";
    keep.hidden = viewKey(viewNow()) === viewKey({});
    $("crm-rename").hidden = !on;
  }
  async function renameView() {
    const on = viewOn(), name = on && String(await askPrompt("Name of this filter", on.name) || "").trim().slice(0, 40);
    if (!name || name === on.name) return;
    const views = crmPrefs().views;
    if (views.some(v => v.id !== on.id && norm(v.name) === norm(name))) return notify("There is already a filter with this name");
    if (setCrmPrefs({ views: views.map(v => v.id === on.id ? { ...v, name } : v) })) { render(); notify("Filter renamed"); }
  }
  function showView(id) {
    const v = crmPrefs().views.find(x => x.id === id);
    if (!v) return;
    if (v.id === viewOn()?.id) return clearFilters(false);
    if (v.funnel && v.funnel !== "none" && !savedFunnels().some(p => "id:" + p.id === v.funnel)) return notify("The funnel of this filter was deleted, so it finds nobody");
    for (const [k, el] of Object.entries(VIEW).map(([k, id]) => [k, $(id)])) {
      const want = String(v[k] || "");
      if (el.options && ![...el.options].some(o => o.value === want)) el.add(new Option(k === "more" ? "Lost: " + lostText(want.slice(5)) : k === "source" ? wayName(want) : want.replace(/^(is|from):/, ""), want));
      el.value = want;
    }
    detailOpen = false;
    listLimit = 200;
    render();
  }
  async function keepView() {
    const views = crmPrefs().views, on = viewOn();
    if (on) {
      if (setCrmPrefs({ views: views.filter(v => v !== on && v.id !== on.id) })) { render(); notify("Filter " + on.name + " deleted. The contacts stay", () => { setCrmPrefs({ views }); render(); }); }
      return;
    }
    if (views.length >= MAX_VIEWS) return notify("You can keep " + MAX_VIEWS + " filters. Delete one first");
    const now = viewNow(), words = [now.q, ...["stage", "source", "tag", "owner", "funnel", "more"].filter(k => now[k]).map(k => optionText($(VIEW[k])))].filter(Boolean).join(", ");
    const name = String(await askPrompt("Name of this filter", words.slice(0, 40)) || "").trim().slice(0, 40);
    if (!name) return;
    if (views.some(v => norm(v.name) === norm(name))) return notify("There is already a filter with this name");
    if (setCrmPrefs({ views: [...views, { ...now, id: uid(), name }] })) { render(); notify("Filter saved. It stays above the list"); }
  }

  // New options, same choice. A choice that nobody matches any more stays, so the list does not suddenly show everyone.
  function setOptions(el, html) {
    if (!el) return;
    const was = el.value, text = optionText(el);
    el.innerHTML = html;
    if (was && contacts.length && ![...el.options].some(o => o.value === was)) el.add(new Option(text + " (0)", was));
    el.value = [...el.options].some(o => o.value === was) ? was : "";
  }

  function moreFilterTest(value) {
    if (!value) return null;
    if (value.startsWith("lost:")) return c => c.stage === "lost" && c.lostReason === value.slice(5);
    if (value === "due") return followUpDue;
    if (value === "planned") return c => Boolean(followDay(c)) && !c.optedOut;
    if (value === "none") return c => !followDay(c) && !c.optedOut && c.stage !== "customer" && c.stage !== "lost";
    if (value === "bare") return c => !c.email && !c.phone && !c.handle;
    if (value === "twins") { const twins = duplicateIndex(); return c => twins.has(c.id); }
    return null;
  }

  // "@Sara" and "sara" are one name: it is shown once.
  const sameHandle = c => norm(c.handle).replace(/^@/, "") === norm(c.name).replace(/^@/, "");
  // Who can look after a contact: nobody, you, the people of My team, and names that contacts already carry.
  function ownerOptions(now) {
    const team = window.OmniTeam?.people?.() || [], me = team.find(p => p.me), mine = new Set(["owner", "me", "you", norm(me?.name)].filter(Boolean)), cur = String(now || "").trim();
    const names = new Map(team.filter(p => !p.me && p.name).map(p => [norm(p.name), p.name]));
    for (const x of [cur, ...contacts.map(c => c.owner)]) if (x && !mine.has(norm(x)) && !names.has(norm(x))) names.set(norm(x), x);
    const you = me?.name && !["you", "me", "owner"].includes(norm(me.name)) ? me.name + " (you)" : "You";
    return [["", "Nobody"], ["Owner", you], ...[...names.values()].map(n => [n, n])].map(([v, t]) => `<option value="${escH(v)}"${(v === "Owner" ? mine.has(norm(cur)) : norm(v) === norm(cur)) ? " selected" : ""}>${escH(t)}</option>`).join("");
  }

  // The yes to WhatsApp broadcasts. A form on a site that says "contact me" is not this yes, so it is only shown when somebody recorded it.
  function consentLine(c) {
    const ways = window.OmniWhatsAppInbox?.consentWays, yes = c.waConsent;
    if (!ways || !c.phone || c.optedOut) return "";
    return `<label class="crm-why"><span>WhatsApp broadcasts</span><select id="crm-wa-consent"><option value="">${yes ? "Take back their yes" : "Not asked yet"}</option>${ways.map(([v, t]) => `<option value="${escH(v)}"${yes?.how === v ? " selected" : ""}>Agreed ${escH(t)}${yes?.how === v && yes.at ? ", " + escH(dayText(String(yes.at).slice(0, 10))) : ""}</option>`).join("")}</select></label>`;
  }

  function refreshMoreFilter(twins) {
    const select = $("crm-more-filter");
    if (!select) return;
    const n = fn => contacts.filter(fn).length, sources = new Map(), tags = new Map(), ways = new Map(), owners = new Map();
    for (const c of contacts) {
      for (const w of waysOf(c)) ways.set(w, (ways.get(w) || 0) + 1);
      for (const s of list(c.sources)) if (wayOf(s, c) === "other") sources.set(s, (sources.get(s) || 0) + 1);
      if (c.owner) owners.set(norm(c.owner), [c.owner, (owners.get(norm(c.owner))?.[1] || 0) + 1]);
      for (const t of new Set(list(c.tags).map(x => x.toLowerCase()))) tags.set(t, (tags.get(t) || 0) + 1);
    }
    const opt = (v, text) => `<option value="${escH(v)}">${escH(text)}</option>`;
    const top = map => [...map].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 40);
    setOptions(select, opt("", "Everyone")
      + `<optgroup label="Follow-ups">${opt("due", "Follow-up due (" + n(followUpDue) + ")")}${opt("planned", "Follow-up planned (" + n(c => followDay(c) && !c.optedOut) + ")")}${opt("none", "No follow-up planned")}</optgroup>`
      + (lostCounts().length ? `<optgroup label="Lost">${lostCounts().map(([why, k]) => opt("lost:" + why, "Lost: " + (lostText(why) || "No reason") + " (" + k + ")")).join("")}</optgroup>` : "")
      + `<optgroup label="Clean up">${opt("twins", "Possible duplicates (" + twins.size + ")")}${opt("bare", "No email, phone or handle")}</optgroup>`);
    const fill = (id, html) => setOptions($(id), html);
    fill("crm-source-filter", opt("", "Everywhere") + WAYS.filter(w => ways.has(w.id)).map(w => opt(w.id, wayName(w.id) + " (" + ways.get(w.id) + ")")).join("")
      + (sources.size ? `<optgroup label="Another place">${opt("other", "Any other place (" + ways.get("other") + ")")}${top(sources).map(([s, k]) => opt("from:" + s, s + " (" + k + ")")).join("")}</optgroup>` : ""));
    fill("crm-tag-filter", opt("", "Any tag") + top(tags).map(([t, k]) => opt(t, t + " (" + k + ")")).join(""));
    fill("crm-owner-filter", opt("", "Anyone") + [...owners].sort((a, b) => a[1][0].localeCompare(b[1][0])).map(([k, [name, m]]) => opt("is:" + k, name + " (" + m + ")")).join("") + (owners.size ? opt("none", "Nobody yet (" + n(c => !c.owner) + ")") : ""));
  }

  const SORTS = {
    updated: (a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)),
    name: (a, b) => a.name.replace(/^@/, "").localeCompare(b.name.replace(/^@/, "")),
    deal: (a, b) => (b.dealValue ?? -1) - (a.dealValue ?? -1),
    follow: (a, b) => (followDay(a) || "9999").localeCompare(followDay(b) || "9999")
  };

  // True for the people that a set of choices finds, on screen or saved.
  function rowTest(v) {
    const q = String(v.q || "").trim().toLowerCase();
    const digits = /^[+()0-9.\s-]+$/.test(q) ? phoneDigits(q).replace(/^0/, "") : "";
    const st = v.stage || "", inFunnel = funnelFilterTest(v.funnel), more = moreFilterTest(v.more), also = pickedFilters(v);
    return c => {
      if (st && c.stage !== st) return false;
      if (inFunnel && !inFunnel(c)) return false;
      if (more && !more(c)) return false;
      if (also.some(test => !test(c))) return false;
      if (!q) return true;
      if (digits.length >= 3 && (phoneDigits(c.phone).includes(digits) || samePhone(phoneDigits(c.phone), phoneDigits(q)))) return true;
      return [
        c.name,
        c.person,
        c.email,
        c.phone,
        c.handle,
        c.channel,
        c.source,
        c.owner,
        c.website,
        c.followUpNote,
        c.utmSource,
        c.utmCampaign,
        c.funnelName,
        ...(c.tags || []),
        ...list(c.sources),
        ...[...waysOf(c)].map(wayName),
        ...Object.values(customOf(c)),
        ...list(c.tasks).map(t => t.text),
        ...list(c.timeline).filter(t => NOTE_KINDS.includes(t?.source)).map(t => t.text)
      ].join(" ").toLowerCase().includes(q);
    };
  }
  function matchingContacts() {
    const rows = contacts.filter(rowTest(viewNow())), sort = SORTS[$("crm-sort")?.value];
    return sort ? rows.sort(sort) : rows;
  }

  let renderedContactSource;
  function exportMatchingContacts(only) {
    try {
      if (localStorage.getItem(KEY) !== renderedContactSource) {
        render();
        notify("Contacts changed. Review the updated results, then export again.");
        return;
      }
    } catch {
      notify("Could not read your contacts. No file was downloaded.");
      return;
    }
    return downloadContactsCsv(only?.size ? contacts.filter(c => only.has(c.id)) : matchingContacts());
  }

  function exportCsv() {
    return downloadContactsCsv(load());
  }

  function downloadContactsCsv(rows) {
    if (!rows.length) {
      notify("No contacts to export yet");
      return "";
    }
    const own = crmPrefs().fields, funnels = savedFunnels();
    const lines = [[...CSV_HEADERS, ...own.map(f => f.label)].map(csvEscape).join(",")];
    for (const c of rows) {
      const row = [
        c.name,
        c.email,
        c.phone,
        c.handle,
        c.channel,
        c.stage,
        c.dealValue !== null && Number.isFinite(c.dealValue) ? String(c.dealValue) : "",
        c.utmSource,
        c.utmCampaign,
        [c.funnelName, ...funnels.filter(p => list(c.funnelIds).includes(p.id)).map(p => p.name)].filter(Boolean).join(" | "),
        c.source,
        c.optedOut ? "true" : "false",
        (c.tags || []).join(", "),
        c.owner,
        c.createdAt,
        c.updatedAt,
        c.person,
        c.website,
        c.profileUrl,
        c.followUpDone ? "" : c.followUpAt,
        c.followUpDone ? "" : c.followUpNote,
        list(c.sources).join(" | "),
        list(c.timeline).filter(t => NOTE_KINDS.includes(t?.source)).map(t => String(t.at || "").slice(0, 10) + " " + t.source + ": " + t.text).join("\n"),
        valued(c) ? currencyOf(c) : "",
        lostText(c.lostReason),
        ...own.map(f => customOf(c)[f.id] ?? "")
      ];
      lines.push(row.map(csvEscape).join(","));
    }
    const csv = lines.join("\r\n") + "\r\n";
    if (typeof Blob === "function" && typeof URL === "function" && typeof URL.createObjectURL === "function") {
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "omnisocial-contacts-" + new Date().toLocaleDateString("sv-SE") + ".csv";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    }
    notify("Exported " + rows.length + " " + (rows.length === 1 ? "contact" : "contacts") + " to CSV");
    return csv;
  }

  function parseCsv(text) {
    const clean = String(text || "").replace(/^\uFEFF/, "");
    // Excel in many countries saves with ; and some tools with tabs. The header line shows which one it is.
    const head = (clean.split(/[\r\n]/).find(x => x.trim()) || "").replace(/"[^"]*"/g, "");
    const cell = [",", ";", "\t"].sort((a, b) => head.split(b).length - head.split(a).length)[0];
    const rows = [];
    let row = [];
    let field = "";
    let inQuotes = false;

    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      if (inQuotes) {
        if (ch === '"') {
          if (clean[i + 1] === '"') {
            field += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          field += ch;
        }
      } else if (ch === '"') {
        if (field === "") {
          inQuotes = true;
        } else {
          field += ch;
        }
      } else if (ch === cell) {
        row.push(field);
        field = "";
      } else if (ch === "\r" || ch === "\n") {
        if (ch === "\r" && clean[i + 1] === "\n") i++;
        row.push(field);
        field = "";
        if (row.some(cell => cell.trim() !== "")) rows.push(row);
        row = [];
      } else {
        field += ch;
      }
    }
    row.push(field);
    if (row.some(cell => cell.trim() !== "")) rows.push(row);
    return rows;
  }

  function setImportStatus(msg, isError = false) {
    lastImportStatus = String(msg || "");
    const el = $("crm-import-status");
    if (el) {
      el.textContent = lastImportStatus;
      el.hidden = !lastImportStatus;
      el.setAttribute("role", isError ? "alert" : "status");
    }
  }

  // Form services export one row per lead. A single "contact" column can hold an email or a WhatsApp number.
  function splitContactColumn(rec) {
    const value = rec.contact || "";
    if (!value) return;
    if (/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(value)) rec.email = rec.email || value;
    else if (/^\+?[\d\s().-]{7,}$/.test(value) && phoneDigits(value).length >= 7) rec.phone = rec.phone || value;
    else if (/^@\S+$/.test(value)) rec.handle = rec.handle || value;
    else rec.name = rec.name || value;
  }

  const IDENTITY_FIELDS = ["name", "firstName", "email", "phone", "handle", "contact"];
  const ownField = label => crmPrefs().fields.find(f => norm(f.label) === norm(label));
  const csvColumns = head => head.map(h => CSV_HEADER_MAP[String(h || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "")] || (ownField(h) ? "own:" + ownField(h).id : ""));
  // Exported cells that start with a sign carry a quote mark in front, so a spreadsheet never runs them. Take it off again.
  const csvCell = v => String(v ?? "").trim().replace(/^'(?='?\s*[=+\-@|]|'?[\t\r])/, "");

  // Turns CSV rows into people for Contacts. A row without a name, email, phone or handle becomes null.
  function csvPeople(rows, colMap, defaults = {}) {
    const funnels = new Map(savedFunnels().map(p => [norm(p.name), p]));
    return rows.map(cells => {
      const rec = {};
      for (let c = 0; c < colMap.length; c++) {
        const field = colMap[c];
        if (!field) continue;
        const val = csvCell(cells[c]);
        if (val && !rec[field]) rec[field] = val;
      }
      if (rec.phone2 && !rec.phone) { rec.phone = rec.phone2; rec.phone2 = ""; }
      if (rec.email2 && !rec.email) { rec.email = rec.email2; rec.email2 = ""; }
      splitContactColumn(rec);
      // A row that names a saved project goes there. Otherwise it belongs to the funnel the file was opened from.
      // An export writes the names of several funnels in one cell.
      const more = !funnels.has(norm(rec.funnelName)) && / \| /.test(rec.funnelName || "") ? rec.funnelName.split(" | ") : [];
      if (more.length) rec.funnelName = more.shift();
      const funnel = funnels.get(norm(rec.funnelName)) || (defaults.funnelName ? { id: defaults.funnelId, name: defaults.funnelName } : null);
      const funnelName = funnel?.name || rec.funnelName || "";
      const fromForm = Boolean(rec.sourcePage || defaults.funnelName);
      const formSource = funnelName ? funnelName + (rec.sourcePage ? " › " + rec.sourcePage : "") : rec.sourcePage;
      const combinedName = rec.name || [rec.firstName, rec.lastName].filter(Boolean).join(" ").trim();
      const email = rec.email || "";
      const phone = rec.phone || "";
      const handle = rec.handle || "";
      if (!combinedName && !email && !phone && !handle) return null;

      const rawDeal = parseDealValue(rec.dealValue);
      const optedOut = parseBool(rec.optedOut) || normalizeStage(rec.stage, false) === "opted_out";
      const tags = rec.tags ? rec.tags.split(/[,;|]/).map(t => t.trim()).filter(Boolean) : [];
      if (/^[ab]$/i.test(rec.variant || "")) tags.push("variant-" + rec.variant.toLowerCase());
      return {
        fromForm,
        name: combinedName || handle || email || phone,
        email,
        phone,
        handle,
        channel: rec.channel || (fromForm ? "Website / Funnel" : "Instagram"),
        source: rec.source || (fromForm && formSource ? formSource : "CSV import"),
        sources: rec.sources ? rec.sources.split("|") : [],
        stage: normalizeStage(rec.stage, optedOut),
        optedOut,
        dealValue: rawDeal === undefined ? null : rawDeal,
        utmSource: rec.utmSource || "",
        utmCampaign: rec.utmCampaign || "",
        funnelName,
        funnelId: funnel?.id || "",
        funnelIds: more.map(x => funnels.get(norm(x))?.id).filter(Boolean),
        tags,
        owner: rec.owner || "",
        person: rec.person || "",
        website: rec.website || "",
        profileUrl: rec.profileUrl || "",
        followUpAt: followTime(rec.followUpAt),
        followUpNote: rec.followUpNote || "",
        currency: rec.currency || "",
        lostReason: rec.lostReason || "",
        custom: Object.fromEntries(Object.entries(rec).filter(([k]) => k.startsWith("own:")).map(([k, v]) => [k.slice(4), v])),
        alsoPhones: rec.phone2 ? [rec.phone2] : [],
        alsoEmails: rec.email2 ? [rec.email2] : [],
        note: rec.note || (fromForm ? "Lead form entry imported" : "Imported from CSV")
      };
    });
  }

  // Puts the people into the list in memory and says what happened to each one. Saving is the caller's job.
  function addCsvPeople(people) {
    const results = [], out = { added: 0, merged: 0, skipped: 0, capped: 0, stopped: 0, results, stops: [] };
    for (const p of people) {
      if (!p) { out.skipped++; results.push({ kind: "skip" }); continue; }
      const { fromForm, alsoPhones, alsoEmails, ...payload } = p;
      const existing = findExisting(payload);
      if (!existing && contacts.length >= MAX_CONTACTS) { out.capped++; out.skipped++; results.push({ kind: "full" }); continue; }
      // The same file is often opened again next month. Do not repeat its history.
      const saved = upsert(payload, { silent: true, skipLoad: true, dedupeTimeline: true });
      if (saved) keepSpares(saved, alsoPhones, alsoEmails);
      // A yes to ads comes only from a lead form that asked for it. It never replaces a no.
      if (saved && payload.adsConsent && !saved.optedOut && !saved.adsConsent) saved.adsConsent = payload.adsConsent;
      out[existing ? "merged" : "added"]++;
      if (saved?.optedOut) { out.stopped++; out.stops.push(saved); }
      results.push({ kind: existing ? "merge" : "new", name: saved?.name || "", stopped: Boolean(saved?.optedOut) });
    }
    return out;
  }

  // People that were read already, for example the leads of an ad form. One save, with Undo.
  function addReadPeople(people) {
    let before;
    try { load(true, raw => { before = raw; }); } catch { return null; }
    const out = addCsvPeople(people);
    if (!(out.added + out.merged)) return out;
    if (!save()) { load(); render(); return null; }
    const back = undoTo(before), unstop = stopOutreach(out.stops), undo = () => { const done = back(); if (done) unstop(); return done; };
    render();
    return { ...out, undo };
  }

  // Who said yes to ads: [[id, true or false]]. A yes of someone who opted out is not taken.
  function setAdsConsent(pairs, how) {
    let before;
    try { load(true, raw => { before = raw; }); } catch { return null; }
    const now = new Date().toISOString();
    let n = 0;
    for (const [id, yes] of pairs) {
      const c = get(id);
      if (!c || (yes && c.optedOut)) continue;
      c.adsConsent = yes ? { at: now, how: String(how || "") } : { at: now, no: true };
      c.updatedAt = now; n++;
    }
    if (!n || !save()) { load(); render(); return null; }
    const undo = undoTo(before);
    render();
    return { count: n, undo };
  }

  function importCsvText(csvText, beforeRead, defaults = {}, columns) {
    const rows = parseCsv(csvText);
    const refuse = (msg, skipped = 0) => {
      setImportStatus(msg);
      notify(msg);
      return { ok: false, added: 0, merged: 0, skipped, message: msg };
    };
    if (!rows.length) return refuse("This CSV file is empty");
    if (rows.length < 2) return refuse("This CSV only has headers and no contact rows");
    const colMap = columns || csvColumns(rows[0]);
    if (!colMap.some(k => IDENTITY_FIELDS.includes(k))) {
      return refuse("Couldn't find any contact columns. Include at least one column for name, email, phone, or handle.", rows.length - 1);
    }

    function notImported(reason) {
      const message = "Contacts not imported. " + reason;
      setImportStatus(message);
      return { ok: false, added: 0, merged: 0, skipped: 0, message };
    }

    let baseline;
    try { load(true, saved => { baseline = saved; }); }
    catch { return notImported("We couldn’t read your existing contacts. Reload and check your list before trying again."); }
    if (beforeRead !== undefined && beforeRead !== baseline) {
      return notImported("Your contact list changed while this file was being imported. Reload and review your contacts, then choose the CSV again.");
    }
    if (contacts.length > MAX_CONTACTS) {
      return notImported("Your browser has more than 2,000 contacts. Back up your list before making any changes.");
    }
    const { added, merged, skipped, capped, stops } = addCsvPeople(csvPeople(rows.slice(1), colMap, defaults));
    let undo;
    if (added > 0 || merged > 0) {
      let current;
      try { current = localStorage.getItem(KEY); }
      catch {
        load();
        return notImported("We couldn’t read your existing contacts. Check that this browser allows storage and choose the CSV again.");
      }
      if (current !== baseline) {
        load();
        return notImported("Your contact list changed while this file was being imported. Reload and review your contacts, then choose the CSV again.");
      }
      let reason;
      if (!save(error => { reason = error?.name; })) {
        load();
        return notImported(reason === "QuotaExceededError"
          ? "Browser storage is full. Back up your data before freeing space, then choose the CSV again."
          : "Check that this browser allows storage, then choose the CSV again.");
      }
      const back = undoTo(baseline), unstop = stopOutreach(stops);
      undo = () => { if (back()) { unstop(); setImportStatus("Import undone"); } };
      if (!selectedId && contacts[0]) selectedId = contacts[0].id;
      render();
    }

    const parts = [];
    if (added) parts.push(added + " added");
    if (merged) parts.push(merged + " merged");
    if (skipped) parts.push(skipped + " skipped");
    if (capped) parts.push("reached the 2,000-contact limit");
    const msg = (added || merged ? "CSV imported: " : "No contacts imported: ") + parts.join(", ");
    setImportStatus(msg);
    notify(msg, undo);
    return { ok: added > 0 || merged > 0, added, merged, skipped, message: msg, undo };
  }

  // Shows what a file would do before anything is saved. The meaning of each column can be changed here.
  function previewImport(csvText, beforeRead, fileName) {
    const rows = parseCsv(csvText);
    if (rows.length < 2 || typeof openSidePanel !== "function") return importCsvText(csvText, beforeRead);
    const head = rows[0], body = rows.slice(1), colMap = csvColumns(head), projects = savedFunnels(), own = crmPrefs().fields, wanted = importTo;
    importTo = null;
    const fields = [...IMPORT_FIELDS, ...own.map(f => ["own:" + f.id, f.label]), ["new", "A new own field"]];
    const form = () => { const p = projects.find(x => x.id === $("crm-import-funnel")?.value); return p ? { funnelId: p.id, funnelName: p.name } : {}; };
    const sample = c => csvCell(body.find(r => csvCell(r[c]))?.[c]).slice(0, 80);
    openSidePanel("Import contacts", `
      <p class="sub">${escH(fileName)} has ${escH(count(body.length, "row", "rows"))}. Nothing is saved until you press Import.</p>
      <div id="crm-preview-result" role="status"></div>
      ${projects.length ? `<div><label class="flabel" for="crm-import-funnel">Are these form entries of a page?</label><select id="crm-import-funnel"><option value="">No, a normal list</option>${projects.map(p => `<option value="${escH(p.id)}"${p.id === wanted ? " selected" : ""}>${escH(p.name || "Untitled")}</option>`).join("")}</select></div>` : ""}
      <div class="out-links"><button type="button" class="btn" id="crm-preview-go">Import</button><button type="button" class="ghost" data-side-close>Cancel</button></div>
      <div class="out-box"><h3>Columns</h3>
        <p class="sub">Check what each column of your file becomes.</p>
        <ul class="crm-columns">${head.map((h, i) => `<li><label for="crm-col-${i}"><b>${escH(String(h || "").trim() || "Column " + (i + 1))}</b><span>${escH(sample(i) || "Empty")}</span></label>
          <select id="crm-col-${i}" data-crm-column="${i}">${fields.map(([v, l]) => `<option value="${v}"${colMap[i] === v ? " selected" : ""}>${escH(l)}</option>`).join("")}</select></li>`).join("")}</ul></div>
      <div class="out-box"><h3>First rows</h3><ul class="crm-preview" id="crm-preview-rows"></ul></div>`, { key: "crm-import" });

    const paint = () => {
      const named = colMap.some(k => IDENTITY_FIELDS.includes(k)), go = $("crm-preview-go"), box = $("crm-preview-result");
      let people = [], res = null;
      if (named) {
        // A trial run on a copy in memory. The saved list is read again right after.
        load();
        people = csvPeople(body, colMap, form());
        res = addCsvPeople(people);
        load();
      }
      const total = res ? res.added + res.merged : 0;
      go.disabled = !total;
      go.textContent = total ? "Import " + count(total, "contact", "contacts") : "Import";
      box.innerHTML = !named
        ? '<p class="out-warn">Choose at least one column for a name, email, phone or handle.</p>'
        : '<ul class="crm-counts">' + [
          [res.added, "new", "new"],
          [res.merged, "already in Contacts. Empty details are filled in, nothing is overwritten", "already in Contacts. Empty details are filled in, nothing is overwritten"],
          [res.stopped, "opted out. No message buttons or reminders", "opted out. No message buttons or reminders"],
          [res.skipped - res.capped, "row without a name, email, phone or handle will be left out", "rows without a name, email, phone or handle will be left out"],
          [res.capped, "left out, because Contacts holds up to 2,000 people", "left out, because Contacts holds up to 2,000 people"]
        ].filter(x => x[0]).map(([n, one, many]) => `<li><b>${n}</b> ${escH(n === 1 ? one : many)}</li>`).join("") + "</ul>";
      $("crm-preview-rows").innerHTML = !res ? "" : people.slice(0, 6).map((p, i) => {
        const r = res.results[i];
        const label = { new: "New", merge: "Already in Contacts", skip: "Left out", full: "Left out, list is full" }[r.kind];
        return `<li><div><b>${escH(p ? p.name : "Row " + (i + 2))}</b><span class="mod-badge${r.kind === "new" ? " ok" : ""}">${label}</span>${r.stopped ? '<span class="mod-badge danger">Opted out</span>' : ""}</div>
          <span>${escH(p ? [p.handle, p.email, p.phone, stageInfo(p.stage).label, ...p.tags].filter(Boolean).join(" · ") : "No name, email, phone or handle")}</span></li>`;
      }).join("") + (people.length > 6 ? `<li><span>And ${escH(count(people.length - 6, "more row", "more rows"))}</span></li>` : "");
    };
    paint();
    for (const el of document.querySelectorAll("[data-crm-column]")) el.addEventListener("change", () => { colMap[Number(el.dataset.crmColumn)] = el.value; paint(); });
    $("crm-import-funnel")?.addEventListener("change", paint);
    $("crm-preview-go").addEventListener("click", async () => {
      const defaults = form(), made = [];
      colMap.forEach((k, i) => { if (k !== "new") return; const f = { id: "f" + uid(), label: String(head[i] || "").trim().slice(0, 40) || "Column " + (i + 1), type: "text" }; made.push(f); colMap[i] = "own:" + f.id; });
      if (made.length) setCrmPrefs({ fields: [...own, ...made] });
      await closeSidePanel(true);
      importCsvText(csvText, beforeRead, defaults, colMap);
      $("crm-import-status")?.scrollIntoView({ block: "center" });
    });
  }

  function readStoredNames(storageKey) {
    try {
      const raw = JSON.parse(localStorage.getItem(storageKey) || "[]");
      if (!Array.isArray(raw)) return [];
      const names = [];
      for (const item of raw) {
        const n = String(item?.name || "").trim();
        if (n && !names.includes(n)) names.push(n);
      }
      return names.slice(0, 50);
    } catch {
      return [];
    }
  }

  function refreshAttributionDatalists() {
    const funnelList = $("crm-funnel-list");
    if (funnelList) {
      const names = new Set(readStoredNames("sm-sites"));
      for (const c of contacts) {
        if (c.funnelName) names.add(c.funnelName);
      }
      funnelList.innerHTML = [...names].map(n => `<option value="${escH(n)}"></option>`).join("");
    }
    const campList = $("crm-campaign-list");
    if (campList) {
      const names = new Set(readStoredNames("sm-campaigns"));
      for (const c of contacts) {
        if (c.utmCampaign) names.add(c.utmCampaign);
      }
      campList.innerHTML = [...names].map(n => `<option value="${escH(n)}"></option>`).join("");
    }
  }

  function setView(view) {
    activeView = view === "pipeline" ? "pipeline" : "list";
    if (activeView === "pipeline") detailOpen = false; /* the board first, not a person over it */
    syncViewControls();
    render();
  }

  function syncViewControls() {
    const toggle = $("crm-view-toggle");
    if (toggle) {
      toggle.querySelectorAll("[data-crm-view]").forEach(btn => {
        const on = btn.dataset.crmView === activeView;
        btn.setAttribute("aria-pressed", String(on));
        btn.classList.toggle("is-active", on);
      });
    }
    const pipeWrap = $("crm-pipeline-wrap");
    const listCard = $("crm-list-card");
    const workspace = $("crm-workspace");
    if (pipeWrap) pipeWrap.hidden = activeView !== "pipeline";
    if (listCard) listCard.hidden = activeView !== "list";
    if (workspace) workspace.classList.toggle("mod-split", activeView === "list");
  }

  function openContact(id, { revealFromOutside = true } = {}) {
    if (!id) return;
    if (revealFromOutside && !$("s-contacts")?.classList?.contains("active") && typeof openSection === "function") openSection("contacts");
    if (!get(id)) load();
    const match = get(id);
    if (match && revealFromOutside) {
      const searchEl = $("crm-search");
      const stageEl = $("crm-stage-filter");
      if (stageEl && stageEl.value && stageEl.value !== match.stage) stageEl.value = "";
      if (searchEl && searchEl.value) searchEl.value = "";
      const now = viewNow(), inFunnel = funnelFilterTest(now.funnel);
      if (inFunnel && !inFunnel(match)) $("crm-funnel-filter").value = "";
      const more = moreFilterTest(now.more);
      if (more && !more(match)) $("crm-more-filter").value = "";
      if (pickedFilters(now).some(test => !test(match))) for (const f of FILTERS.slice(0, 3)) if ($(f)) $(f).value = "";
    }
    selectedId = id;
    detailOpen = Boolean(match);
    timelineAll = false;
    render();
    const title = $("crm-detail-title");
    if (!title) return;
    title.focus({ preventScroll: true });
    $("crm-detail").scrollTop = 0;
    title.scrollIntoView({ block: matchMedia("(min-width:961px)").matches && activeView === "list" ? "nearest" : "start", behavior: "instant" });
  }

  function clearFilters(focus = true) {
    for (const id of ["crm-search", "crm-stage-filter", ...FILTERS]) if ($(id)) $(id).value = "";
    render();
    if (focus) $("crm-search")?.focus();
  }

  // ---- Ways to reach one person ----
  const inboxRows = () => typeof inbox !== "undefined" && Array.isArray(inbox) ? inbox : [];
  function conversationsOf(c) {
    const channel = contactChannelKey(c.channel), names = new Set([norm(c.handle || c.name), ...(c.handle ? [norm(c.name)] : [])].filter(Boolean));
    const old = new Set(list(c.aliases?.handles)), oldNames = new Set(list(c.aliases?.names));
    return inboxRows().filter(x => {
      const key = norm(x?.sender), where = contactChannelKey(x?.platform);
      return key && ((names.has(key) && where === channel) || old.has(where + "|" + key) || oldNames.has(norm(x.platform) + "|" + key));
    }).sort((a, b) => String(b.received_at || "").localeCompare(String(a.received_at || "")));
  }
  function whatsappThreadOf(c) {
    const phones = [c.phone, ...list(c.aliases?.phones)].map(phoneDigits).filter(d => d.length >= 7);
    if (!phones.length) return null;
    try { return (window.OmniWhatsAppInbox?.threads?.() || []).find(t => phones.some(p => samePhone(p, phoneDigits(t.phone)))) || null; } catch { return null; }
  }
  function profileOf(c) {
    if (c.profileUrl) return webUrl(c.profileUrl);
    const name = c.handle.replace(/^@+/, "");
    if (!/^[A-Za-z0-9._-]{1,100}$/.test(name)) return "";
    const base = { instagram: "https://www.instagram.com/", tiktok: "https://www.tiktok.com/@", youtube: "https://www.youtube.com/@", "facebook page": "https://www.facebook.com/", "linkedin profile": "https://www.linkedin.com/in/", "x (twitter)": "https://x.com/", threads: "https://www.threads.net/@" }[contactChannelKey(c.channel)];
    return base ? base + encodeURIComponent(name) : "";
  }
  function directMessageOf(c) {
    const name = c.handle.replace(/^@+/, ""), channel = contactChannelKey(c.channel);
    if (!/^[A-Za-z0-9._]{1,60}$/.test(name)) return null;
    if (channel === "instagram") return ["Message on Instagram", "https://ig.me/m/" + encodeURIComponent(name)];
    if (channel === "facebook page") return ["Message on Messenger", "https://m.me/" + encodeURIComponent(name)];
    return null;
  }
  const whatsappUrl = phone => {
    const p = String(phone || "").trim(), d = phoneDigits(p);
    return /^(\+|00)/.test(p) && d.length >= 8 && d.length <= 15 ? "https://wa.me/" + d : "";
  };

  function waysToReach(c) {
    const chat = conversationsOf(c)[0], dm = directMessageOf(c), ways = [];
    const link = (href, kind) => `href="${escH(href)}"${/^https?:/.test(href) ? ' target="_blank" rel="noopener noreferrer"' : ""}${kind ? ` data-crm-kind="${kind}"` : ""}`;
    if (chat) ways.push([chat.kind === "comment" ? "Comment" : "Chat", chat.kind === "comment" ? "comment" : "inbox", `data-crm-chat="${escH(chat.id)}"`]);
    if (whatsappThreadOf(c) || whatsappUrl(c.phone)) ways.push(["WhatsApp", "whatsapp", 'data-crm-write="whatsapp"']);
    if (dm) ways.push([contactChannelKey(c.channel) === "instagram" ? "Instagram" : "Messenger", "send", 'data-crm-write="dm"']);
    if (c.email && emailOk(c.email)) ways.push(["Email", "mail", 'data-crm-write="email"']);
    if (c.phone && phoneOk(c.phone)) ways.push(["Call", "phone", link("tel:" + c.phone.replace(/[^\d+]/g, ""), "Call"), "a"]);
    return { ways, look: [[profileOf(c), "Open profile"], [webUrl(c.website), "Open website"]].filter(x => x[0]).map(([href, label]) => [label, "link", link(href), "a"]) };
  }
  function actionBar(c) {
    const { ways, look } = waysToReach(c), main = c.optedOut ? [] : ways.slice(0, 3), rest = [...(c.optedOut ? [] : ways.slice(3)), ...look];
    const round = ([label, icon, attrs, tag = "button"]) => `<${tag}${tag === "button" ? ' type="button"' : ""} class="crm-round" data-gesture="${{ whatsapp: "whatsapp", send: "outreach" }[icon] || "other"}" ${attrs}><span>${ico(icon, 20)}</span>${escH(label)}</${tag}>`;
    const more = `<details class="ad-menu crm-round-more" id="crm-more"><summary class="crm-round" aria-label="More for ${escH(c.name)}"><span>${DOTS}</span>More</summary><div class="ad-menu-list">
      ${rest.map(([label, , attrs, tag = "button"]) => `<${tag}${tag === "button" ? ' type="button"' : ""} class="crm-menu-row" ${attrs}>${escH(label)}</${tag}>`).join("")}
      ${contacts.length > 1 ? '<button type="button" id="crm-merge-with">Merge with another contact</button>' : ""}
      ${c.optedOut ? "" : '<button type="button" id="crm-toggle-optout">Stop messages to them</button>'}
      <button type="button" class="danger" id="crm-delete-btn">Delete contact</button></div></details>`;
    return `${c.optedOut ? `<div class="crm-stopped" id="crm-stopped"><p><b>Do not contact.</b> They asked not to hear from you. Messages, calls and reminders are off.</p><button type="button" class="ghost small" id="crm-allow">Allow contact again</button></div>` : ""}
      <div class="crm-reach" role="group" aria-label="Contact ${escH(c.name)}">${main.map(round).join("")}${more}</div>
      ${c.optedOut || ways.length ? "" : '<p class="v-meta">No way to reach them yet. <button type="button" class="plain" data-crm-edit="crm-detail-phone">Add a number or email</button></p>'}`;
  }

  // Every place this person came from, the day, and a way back to it where there is one.
  function originRows(c) {
    const rows = [], used = new Set(), sources = list(c.sources), day = source => list(c.timeline).filter(e => e?.source === source).map(e => String(e.at)).sort()[0] || "";
    const covers = re => sources.forEach(s => { if (re.test(s)) used.add(s); });
    const seen = new Set();
    for (const x of conversationsOf(c).slice().reverse()) {
      const comment = x.kind === "comment", way = comment ? "comments" : "messages";
      if (seen.has(way)) continue;
      seen.add(way);
      covers(comment ? /comment/i : /^(messages?|inbox|manual inbox)$/i);
      rows.push([comment ? "Comments" : "Messages", x.dm_sent ? "Comment to DM" : "", `<button type="button" class="plain" data-crm-chat="${escH(x.id)}">Open</button>`, x.received_at, way]);
    }
    const thread = whatsappThreadOf(c);
    if (thread) {
      covers(/^whatsapp/i);
      const first = list(whatsappChats().find(t => t.id === thread.id)?.messages).map(m => String(m?.timestamp || "")).filter(Boolean).sort()[0];
      rows.push(["WhatsApp", "", `<button type="button" class="plain" data-crm-thread="${escH(thread.id)}">Open</button>`, first || day("WhatsApp Inbox"), "whatsapp"]);
    }
    for (const o of outreachRowsFor(c).slice(0, 3)) {
      covers(/outreach/i);
      rows.push(["Brand outreach", typeof outWord === "function" && outWord(o) || "", `<button type="button" class="plain" data-crm-brand="${escH(o.id)}" data-brand="${escH(o.brand)}">Open</button>`, o.date, "send"]);
    }
    for (const funnel of savedFunnels().filter(p => belongsToFunnel(c, p))) {
      const from = sources.find(s => norm(s.split("›")[0]) === norm(funnel.name));
      sources.forEach(s => { if (norm(s.split("›")[0]) === norm(funnel.name)) used.add(s); });
      rows.push([funnel.name, funnel.kind === "site" ? "Site" : "Funnel", `<button type="button" class="plain" data-crm-funnel="${escH(funnel.id)}">Open</button>`, from ? day(from) || c.createdAt : "", "form"]);
    }
    const ads = window.OmniCampaigns, campaign = c.utmCampaign && ads?.byTag?.(c.utmCampaign);
    if (campaign) rows.push(["Ad campaign", ads.nameOf(campaign), `<button type="button" class="plain" data-crm-campaign="${escH(campaign)}">Open campaign</button>`]);
    for (const s of sources) if (!used.has(s)) { const way = wayOf(s, c); rows.push([way === "hand" ? "Added by hand" : /^(manual )?inbox$/i.test(s) ? "Messages" : s, "", "", day(s) || c.createdAt, WAYS.find(w => w.id === way)?.icon || "other"]); }
    if (waysOf(c).has("campaign")) rows.push([c.utmCampaign, "Campaign", "", "", "ads"]);
    return rows;
  }

  // One history: what was saved here, together with the messages, comments, chats and outreach that live on their own pages.
  const EVENT_ICONS = [[/^note|^details/i, "note"], [/^call/i, "phone"], [/^message$/i, "send"], [/^meeting/i, "meeting"], [/^follow/i, "check"], [/^compliance/i, "stop"], [/outreach/i, "send"], [/^whatsapp/i, "whatsapp"],
    [/comment/i, "comment"], [/^(messages?|inbox|manual inbox)/i, "inbox"], [/^(pipeline|directory)/i, "move"], [/^(csv|phone)/i, "file"], [/^pasted/i, "paste"]];
  function historyOf(c) {
    const rows = [], live = new Set(), said = new Set();
    const put = (at, where, text, more) => { if (text) rows.push({ at: String(at || ""), where, text: String(text), ...more }); };
    for (const x of conversationsOf(c).slice(0, 60)) {
      const comment = x.kind === "comment", icon = comment ? "comment" : "inbox", where = comment ? "Comments" : "Messages", open = `data-crm-chat="${escH(x.id)}"`;
      live.add("inbox:" + x.id);
      said.add((comment ? "Comment: " : "DM: ") + String(x.message || "").slice(0, 180));
      put(x.received_at, where, x.message, { icon, open });
      for (const r of list(x.earlier)) put(r.at || x.received_at, "Your reply", r.text, { icon, open, own: true });
      if (x.reply) put(x.reply_at || x.received_at, "Your reply", x.reply, { icon, open, own: true });
      if (x.dm_sent) put(x.dm_sent, "Comment to DM", "You sent the private message", { icon: "inbox", open, own: true });
    }
    const thread = whatsappThreadOf(c), chat = thread && whatsappChats().find(t => t.id === thread.id);
    if (chat) {
      live.add("wa:" + chat.id);
      for (const m of list(chat.messages).filter(m => m?.body && (m.direction === "inbound" || m.direction === "outbound")).slice(-40)) {
        said.add("WhatsApp: " + String(m.body).slice(0, 180));
        said.add("WhatsApp: " + m.body);
        put(m.timestamp, m.direction === "inbound" ? "WhatsApp" : "You, on WhatsApp", m.body, { icon: "whatsapp", open: `data-crm-thread="${escH(chat.id)}"`, own: m.direction === "outbound" });
      }
    }
    const stored = list(c.timeline), told = new Set();
    for (const o of outreachRowsFor(c).slice(0, 3)) {
      const open = `data-crm-brand="${escH(o.id)}" data-brand="${escH(o.brand)}"`;
      for (const [key, day, text, own] of outreachEvents(o)) { told.add("outreach:" + o.id + ":" + key); put(day, "Brand outreach", text, { icon: "send", open, own }); }
    }
    stored.forEach((e, i) => {
      if (!e || told.has(e.ref) || (live.has(e.ref) && /^(Comment|DM|WhatsApp): /.test(e.text)) || said.has(e.text)) return;
      const way = wayOf(e.source, null), src = /^(pipeline|directory|details|compliance)/i.test(e.source) ? "" : way === "hand" ? (waysOf(c).has("hand") ? "By hand" : "") : e.source;
      put(e.day ? String(e.at).slice(0, 10) : e.at, src, e.text, { icon: EVENT_ICONS.find(([re]) => re.test(e.source))?.[1] || "hand", del: NOTE_KINDS.includes(e.source) ? e.at + "|" + i : "" });
    });
    return rows.sort((a, b) => b.at.localeCompare(a.at));
  }

  // ---- Write to one person, with the right words ready ----
  function fillText(text, c) {
    const name = (c.person || c.name).trim(), call = name.startsWith("@") ? "" : name;
    return text.replace(/ ?\{name\}/g, call ? " " + call : "").replace(/\{value\}/g, dealText(c) || "…").trim();
  }
  function openMessage(id, way) {
    const c = get(id);
    if (!c || c.optedOut || typeof openSidePanel !== "function") return;
    const thread = whatsappThreadOf(c), dm = directMessageOf(c), wa = whatsappUrl(c.phone), rows = conversationsOf(c).filter(x => x.kind !== "comment");
    const ways = [[wa || thread, "whatsapp", "WhatsApp"], [dm, "dm", dm?.[0].replace(/^Message on /, "") || ""], [c.email && emailOk(c.email), "email", "Email"]].filter(x => x[0]);
    if (!ways.length) return notify("Add a phone number, email or handle first");
    if (!ways.some(x => x[1] === way)) way = ways[0][1];
    // The replies of the way it is sent by. An email can use all of them.
    const saved = typeof allSavedReplies === "function" ? allSavedReplies() : [];
    let replies = [];
    const texts = TEXTS.filter(t => t.id !== "price" || valued(c)), wrote = historyOf(c).some(r => r.own);
    const first = { customer: "thanks", proposal: "follow", qualified: "call" }[c.stage] || (wrote ? "follow" : "hello");
    const chat = whatsappChats().find(t => t.id === thread?.id);
    openSidePanel("Message to " + c.name, `
      ${ways.length > 1 ? `<div class="crm-by" role="group" aria-label="Send by">${ways.map(([, k, label]) => `<button type="button" data-crm-by="${k}" aria-pressed="false">${escH(label)}</button>`).join("")}</div>` : ""}
      <p class="crm-quote" id="crm-text-last" hidden></p>
      <div><label class="flabel" for="crm-text-pick">Start from</label><select id="crm-text-pick"></select></div>
      <div id="crm-subject-row" hidden><label class="flabel" for="crm-text-subject">Subject</label><input id="crm-text-subject" maxlength="150"></div>
      <div><label class="flabel" for="crm-text">Message</label><textarea id="crm-text" rows="7" maxlength="4000"></textarea></div>
      <p class="hintline" id="crm-text-note" role="status"></p>
      <div class="crm-panel-foot"><a class="btn" id="crm-text-go" target="_blank" rel="noopener noreferrer"></a><button type="button" class="ghost" id="crm-text-chat" hidden></button></div>
      <div class="crm-sent" id="crm-text-sent" hidden><p>Sent it? Then keep it in the history.</p><button type="button" class="ghost" id="crm-mark-sent">Yes, it is sent</button></div>`, { key: "crm-message" });
    const body = $("side-body"), box = $("crm-text"), go = $("crm-text-go"), here = $("crm-text-chat");
    let mine = false;
    const label = () => ways.find(x => x[1] === way)[2];
    const fillPick = pick => {
      replies = saved.filter(r => way === "email" || r.in.includes(way)).slice(0, 30);
      const now = replies.some(r => "r:" + r.id === pick) || texts.some(t => "t:" + t.id === pick) ? pick : "t:" + first, option = (value, text) => `<option value="${escH(value)}"${value === now ? " selected" : ""}>${escH(text)}</option>`;
      $("crm-text-pick").innerHTML = texts.map(t => option("t:" + t.id, t.label)).join("") + (replies.length ? `<optgroup label="Your saved replies">${replies.map(r => option("r:" + r.id, r.title)).join("")}</optgroup>` : "");
    };
    fillPick();
    const aim = () => {
      const text = box.value.trim(), subject = $("crm-text-subject").value.trim();
      go.textContent = way === "email" ? "Open in email" : way === "dm" ? "Copy and open " + label() : wa ? "Open in WhatsApp" : "Open the chat";
      go.href = way === "email" ? "mailto:" + encodeURIComponent(c.email).replace(/%40/g, "@") + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(text) : way === "dm" ? dm[1] : wa ? wa + "?text=" + encodeURIComponent(text) : "#whatsapp";
      go.setAttribute("aria-disabled", String(!text));
    };
    const lastSaid = () => {
      if (way === "whatsapp") { const m = list(chat?.messages).filter(x => x?.body && /bound$/.test(x.direction)).slice(-1)[0]; return m?.direction === "inbound" ? String(m.body) : ""; }
      if (way === "dm") { const x = rows[0]; return x && !x.reply ? String(x.message || "") : ""; }
      return "";
    };
    const use = async () => {
      const said = lastSaid(), pick = $("crm-text-pick").value;
      $("crm-text-last").hidden = !said;
      $("crm-text-last").textContent = said ? c.name + ": " + said.slice(0, 300) : "";
      $("crm-subject-row").hidden = way !== "email";
      if (!$("crm-text-subject").value) $("crm-text-subject").value = "Hello from " + (window.OmniWorkspaces?.name?.() || "us");
      here.hidden = way !== "whatsapp" || !wa || !window.OmniWhatsAppHub?.openChat;
      here.textContent = "Open the chat here";
      body.querySelectorAll("[data-crm-by]").forEach(b => { b.setAttribute("aria-pressed", String(b.dataset.crmBy === way)); b.classList.toggle("active", b.dataset.crmBy === way); });
      $("crm-text-note").textContent = "";
      if (!mine) {
        box.value = fillText(pick.startsWith("r:") ? replies.find(r => r.id === pick.slice(2)).body : TEXTS.find(t => t.id === pick.slice(2)).text, c);
        // They wrote last, so an answer fits better than a standard text.
        if (said && !pick.startsWith("r:") && !use.picked && window.OmniReplyAI?.suggest) {
          const now = way, s = await window.OmniReplyAI.suggest({ messages: way === "whatsapp" ? list(chat?.messages) : [{ direction: "inbound", body: said }], name: c.person || c.name, savedReplies: replies, channel: label() }).catch(() => null);
          if (s?.text && now === way && !mine && $("crm-text") === box) { box.value = s.text; $("crm-text-note").textContent = "This answers their last message. Check it before you send it."; }
          else if (s?.source === "blocked") $("crm-text-note").textContent = "Their last message asks you to stop. Check it before you write.";
        }
      }
      aim();
    };
    body.addEventListener("click", e => { const b = e.target.closest("[data-crm-by]"); if (b) { way = b.dataset.crmBy; fillPick($("crm-text-pick").value); void use(); } });
    $("crm-text-pick").addEventListener("change", () => { mine = false; use.picked = true; void use(); });
    box.addEventListener("input", () => { mine = true; aim(); });
    $("crm-text-subject").addEventListener("input", aim);
    go.addEventListener("click", e => {
      const text = box.value.trim();
      if (!text) { e.preventDefault(); return box.focus(); }
      if (way === "dm") { e.preventDefault(); copyAndOpen(text, dm[1], "Message copied. Paste it in " + label()); }
      if (way === "whatsapp" && !wa) { e.preventDefault(); return void openThreadWith(thread.id, text); }
      $("crm-text-sent").hidden = false;
      $("crm-text-sent").scrollIntoView({ block: "nearest" });
    });
    here.addEventListener("click", async () => { const text = box.value.trim(); await closeSidePanel(true); window.OmniWhatsAppHub.openChat({ name: c.name, phone: c.phone, contactId: c.id, draft: text }); });
    $("crm-mark-sent").addEventListener("click", async () => {
      const text = box.value.trim(), by = label();
      await closeSidePanel(true);
      const inChat = way === "whatsapp" && window.OmniWhatsAppInbox?.recordSent?.({ phone: c.phone, body: text });
      if (inChat) { render(); return notify("Saved in the WhatsApp chat and the history"); }
      // An answer to their last message closes that message in Messages too, and shows in the history from there.
      const row = way === "dm" && typeof keepInboxReply === "function" && inboxRows().find(x => x.id === rows[0]?.id);
      if (row && !row.reply && contactChannelKey(row.platform) === contactChannelKey(c.channel)) {
        const was = clone(row), paint = () => { if (typeof renderInbox === "function") renderInbox(); if (typeof renderNavCounts === "function") renderNavCounts(); render(); };
        if (!keepInboxReply(row, text, { sent: true })) return;
        const kept = row.reply;
        paint();
        return notify("Saved in Messages and the history", () => {
          const x = inboxRows().find(y => y.id === was.id);
          if (!x || x.reply !== kept) return setTimeout(() => notify("This message changed since then"), 0);
          Object.keys(x).forEach(k => delete x[k]);
          Object.assign(x, was);
          store.set("sm-inbox", inbox);
          paint();
        });
      }
      change(c.id, x => addEvent(x, "Message", by + ": " + text), "Saved in the history");
    });
    void use();
    box.focus();
  }
  async function openThreadWith(thread, draft = "") {
    await closeSidePanel(true);
    openSection("whatsapp");
    setTimeout(() => { if (window.OmniWhatsAppInbox?.openThread?.(thread, draft) === false) notify("Choose this chat in the WhatsApp list"); }, 0);
  }

  // ---- Work on several contacts at once ----
  function paintPicked() {
    const list = $("crm-list"), n = picked.size, bar = $("crm-bulk"), rows = [...list.querySelectorAll("[data-crm-pick]")];
    rows.forEach(b => { b.checked = picked.has(b.dataset.crmPick); b.closest(".item").classList.toggle("is-picked", b.checked); });
    list.classList.toggle("is-picking", n > 0 || picking);
    bar.hidden = !(n || picking) || activeView !== "list";
    bar.classList.toggle("is-none", !n);
    $("crm-count").hidden = !bar.hidden;
    $("crm-every").checked = rows.length > 0 && rows.every(b => b.checked);
    $("crm-every").indeterminate = n > 0 && !$("crm-every").checked;
    if (!bar.firstChild) bar.innerHTML = `<b id="crm-bulk-n" role="status"></b>
      <select id="crm-bulk-stage" aria-label="Move the picked contacts to a stage"><option value="">Move to stage</option>${stageOptions("")}</select>
      <button type="button" class="ghost small" data-crm-bulk="tag">Add tag</button>
      <details class="ad-menu"><summary class="ghost small" aria-label="More for the picked contacts">${DOTS}</summary><div class="ad-menu-list">
        <button type="button" data-crm-bulk="owner">Set owner</button><button type="button" data-crm-bulk="follow">Set follow-up</button><button type="button" data-crm-bulk="export">Export to CSV</button>
        <button type="button" data-crm-bulk="merge" id="crm-bulk-merge">Merge these two</button><button type="button" data-crm-bulk="stop">Stop messages to them</button><button type="button" class="danger" data-crm-bulk="delete">Delete</button></div></details>
      <button type="button" class="plain" data-crm-bulk="none">Cancel</button>`;
    $("crm-bulk-n").textContent = n + " picked";
    $("crm-bulk-merge").hidden = n !== 2;
  }
  async function bulk(kind, value) {
    const ids = new Set([...picked].filter(get)), who = count(ids.size, "contact", "contacts"), stage = $("crm-bulk-stage");
    if (stage) stage.value = "";
    picking = false;
    if (!ids.size || kind === "none") { picked.clear(); paintPicked(); return void $("crm-search")?.focus({ preventScroll: true }); }
    if (kind === "export") return void exportMatchingContacts(ids);
    if (kind === "merge") { const [a, b] = [...ids]; picked.clear(); paintPicked(); return openMerge(a, b); }
    if (kind === "tag") {
      const tag = String(await askPrompt("Tag for " + who, "") || "").trim().replace(/,/g, " ").slice(0, 40);
      if (tag) changeMany(ids, c => list(c.tags).some(t => norm(t) === norm(tag)) ? false : void (c.tags = [...list(c.tags), tag]), hit => "Tag " + tag + " added to " + count(hit.length, "contact", "contacts"));
      return;
    }
    if (kind === "owner") {
      const now = [...new Set([...ids].map(id => get(id)?.owner || ""))], chosen = new Set(ids);
      postDialog({ title: "Who looks after " + (ids.size === 1 ? "this contact" : "these " + who) + "?", okLabel: "Save", id: "crm-owner",
        body: `<label class="flabel" for="crm-owner-pick">Owner</label><select id="crm-owner-pick">${ownerOptions(now.length === 1 ? now[0] : "")}</select><p class="hintline">Add people in My team.</p>`,
        onOk: d => { const owner = d.querySelector("#crm-owner-pick").value; changeMany(chosen, c => { c.owner = owner; }, owner ? (owner === "Owner" ? "You now look" : owner + " now looks") + " after " + who : "Owner removed from " + who); } });
      return;
    }
    if (kind === "follow") {
      const day = await askPrompt("Remind you about " + who + " on", addDays(today(), 1), "date");
      if (day === null) return;
      if (!isDay(day) || day < today()) return notify("Choose today or a later day");
      changeMany(ids, c => { if (c.optedOut) return false; addStep(c, "Follow up", day); }, hit => "Reminder set for " + nearDay(day) + " on " + count(hit.length, "contact", "contacts") + (hit.length < ids.size ? ". Opted out people were left out" : ""));
      return;
    }
    if (kind === "delete") {
      let before;
      try { load(true, raw => { before = raw; }); } catch { return notify("Your contact list could not be read. Reload the page and try again"); }
      contacts = contacts.filter(c => !ids.has(c.id));
      detailOpen = false;
      picked.clear();
      if (!save()) { load(); return render(); }
      const back = undoTo(before);
      render();
      return notify(who + " deleted", back);
    }
    const target = kind === "stop" ? "opted_out" : value, out = target === "opted_out", told = [];
    if (out && !(await askConfirm("Stop messages and reminders to " + who + "?", { okLabel: "Stop messages" }))) return;
    const why = target === "lost" ? await askWhyLost(stage, count(ids.size, "contact", "contacts")) : "";
    if (why === null) return;
    // Someone who asked not to be contacted is never moved back in a group. That is asked one by one.
    const hit = changeMany(ids, c => {
      if (c.stage === target || (c.optedOut && !out)) return false;
      if (out) { c.stageBefore = c.stage; addEvent(c, "Compliance", "Marked as opted out (do-not-contact)"); told.push(c.id); } else addEvent(c, "Pipeline", "Moved to " + stageInfo(target).label + (why ? ": " + lostText(why) : ""));
      c.stage = target;
      c.optedOut = out;
      c.lostReason = why;
    });
    if (!hit) return;
    const kept = ids.size - hit.length;
    for (const id of told) if (get(id)) tellOutreach(get(id), true);
    picked.clear();
    paintPicked();
    if (!hit.length) return notify(out ? "They were opted out already" : "Nobody was moved. Opted out people are moved one by one");
    const back = bulkUndo;
    notify(count(hit.length, "contact", "contacts") + (out ? " opted out" : " moved to " + stageInfo(target).label) + (kept && !out ? ". " + kept + " left as they were" : ""), () => { if (back?.() && told.length) for (const id of told) if (get(id)) tellOutreach(get(id), false); });
  }

  // ---- Currency and own fields ----
  function openFields() {
    if (typeof openSidePanel !== "function") return;
    const prefs = crmPrefs();
    openSidePanel("Currency and own fields", `
      <div><label class="flabel" for="crm-pref-currency">Currency for new deals</label><select id="crm-pref-currency">${currencyOptions(prefs.currency)}</select></div>
      <h3>Own fields</h3>
      <ul class="crm-fields" id="crm-fields"></ul>
      <form class="crm-field-new" id="crm-field-new" novalidate><div><label class="flabel" for="crm-field-name">New field</label><input id="crm-field-name" maxlength="40" placeholder="Wedding date"></div>
        <div><label class="flabel" for="crm-field-type">Kind</label><select id="crm-field-type">${FIELD_KINDS.map(([v, l]) => `<option value="${v}">${escH(l)}</option>`).join("")}</select></div>
        <div id="crm-field-choices-row" hidden><label class="flabel" for="crm-field-choices">Choices, with a comma between them</label><input id="crm-field-choices" maxlength="300" placeholder="Small, Medium, Large"></div>
        <button type="submit" class="ghost">Add field</button></form>`, { key: "crm-fields" });
    const paint = () => {
      const { fields } = crmPrefs();
      $("crm-fields").innerHTML = fields.map(f => `<li><span class="v-row-main"><b>${escH(f.label)}</b><span class="v-meta">${escH((FIELD_KINDS.find(k => k[0] === f.type) || FIELD_KINDS[0])[1])}, filled in for ${escH(count(contacts.filter(c => customOf(c)[f.id]).length, "contact", "contacts"))}</span></span>
        <button type="button" class="plain" data-crm-field-name="${escH(f.id)}">Rename</button><button type="button" class="plain danger" data-crm-field-del="${escH(f.id)}" aria-label="Delete the field ${escH(f.label)}">Delete</button></li>`).join("") || '<li class="v-meta">No own fields yet. They show in the details of each contact and in the export.</li>';
    };
    const keep = fields => { if (!setCrmPrefs({ fields })) { notify("The field could not be saved. Browser storage is full"); return false; } paint(); render(); return true; };
    paint();
    $("crm-pref-currency").addEventListener("change", e => { if (setAppPrefs({ money: e.target.value }) !== false) { render(); notify("New deals are in " + e.target.value + ". Saved amounts keep their own currency"); } });
    $("crm-field-type").addEventListener("change", e => { $("crm-field-choices-row").hidden = e.target.value !== "choice"; });
    $("crm-field-new").addEventListener("submit", e => {
      e.preventDefault();
      const label = $("crm-field-name").value.trim(), type = $("crm-field-type").value, options = [...new Set($("crm-field-choices").value.split(",").map(x => x.trim()).filter(Boolean))].slice(0, 30), { fields } = crmPrefs();
      if (!label) return $("crm-field-name").focus();
      if (ownField(label)) return notify("There is already a field with this name");
      if (fields.length >= 30) return notify("You can have up to 30 own fields");
      if (type === "choice" && options.length < 2) { $("crm-field-choices").focus(); return notify("Write at least two choices"); }
      if (!keep([...fields, { id: "f" + uid(), label, type, ...(type === "choice" ? { options } : {}) }])) return;
      e.target.reset();
      $("crm-field-choices-row").hidden = true;
      $("crm-field-name").focus();
    });
    $("crm-fields").addEventListener("click", async e => {
      const del = e.target.closest("[data-crm-field-del]"), name = e.target.closest("[data-crm-field-name]"), { fields } = crmPrefs();
      if (name) {
        const f = fields.find(x => x.id === name.dataset.crmFieldName), next = String(await askPrompt("New name for this field", f.label) || "").trim().slice(0, 40);
        if (next && next !== f.label) keep(fields.map(x => x === f ? { ...x, label: next } : x));
      } else if (del) {
        const f = fields.find(x => x.id === del.dataset.crmFieldDel);
        // What was typed stays with each contact, so Undo brings everything back.
        if (keep(fields.filter(x => x !== f))) notify("Field " + f.label + " deleted", () => { setCrmPrefs({ fields }); render(); });
      }
    });
  }
  const currencyOptions = now => (CURRENCIES.includes(now) ? CURRENCIES : [now, ...CURRENCIES]).map(x => `<option${x === now ? " selected" : ""}>${escH(x)}</option>`).join("");
  function ownInputs(prefix, values) {
    return crmPrefs().fields.map(f => {
      const id = prefix + "own-" + f.id, v = String(values[f.id] ?? "");
      return `<div><label class="flabel" for="${escH(id)}">${escH(f.label)}</label>${f.type === "choice"
        ? `<select id="${escH(id)}"><option value=""></option>${[...new Set([...list(f.options), ...(v ? [v] : [])])].map(o => `<option${o === v ? " selected" : ""}>${escH(o)}</option>`).join("")}</select>`
        : `<input id="${escH(id)}" value="${escH(v)}" maxlength="500"${f.type === "number" ? ' type="number" step="any"' : f.type === "date" ? ' type="date"' : ""}>`}</div>`;
    }).join("");
  }
  function paintOwnFields() {
    const cur = $("crm-currency"), was = cur.value;
    cur.innerHTML = currencyOptions(was || crmPrefs().currency);
    const typed = Object.fromEntries(crmPrefs().fields.map(f => [f.id, $("crm-own-" + f.id)?.value || ""]));
    $("crm-own-fields").innerHTML = ownInputs("crm-", typed);
  }

  function twinsOf(c, twins) {
    return [...(twins.get(c.id) || [])].map(([id, why]) => [get(id), why]).filter(x => x[0]).slice(0, 3);
  }

  // Merge panel: pick who to merge with, then which value wins where the two differ.
  function openMergePicker(id) {
    const c = get(id);
    if (!c || typeof openSidePanel !== "function") return;
    openSidePanel("Merge " + c.name + " with", `<p class="sub">Choose the other entry of the same person.</p>
      <input type="search" id="crm-merge-search" placeholder="Search name, email, phone or handle" aria-label="Search contacts to merge with">
      <ul class="crm-preview" id="crm-merge-list"></ul>`, { key: "crm-merge" });
    const paint = () => {
      const q = $("crm-merge-search").value.trim().toLowerCase(), digits = phoneDigits(q);
      const rows = contacts.filter(x => x.id !== id && (!q || [x.name, x.person, x.email, x.phone, x.handle].join(" ").toLowerCase().includes(q) || (digits.length >= 3 && phoneDigits(x.phone).includes(digits))));
      $("crm-merge-list").innerHTML = rows.slice(0, 20).map(x => `<li><div><b>${escH(x.name)}</b><button type="button" class="ghost small" data-crm-merge="${escH(x.id)}">Choose</button></div><span>${escH([x.handle, x.email, x.phone].filter(Boolean).join(" · ") || x.source)}</span></li>`).join("")
        + (rows.length > 20 ? `<li><span>${rows.length - 20} more. Type to narrow the list.</span></li>` : "") || '<li><span>No other contact matches.</span></li>';
    };
    paint();
    $("crm-merge-search").addEventListener("input", paint);
    $("crm-merge-list").addEventListener("click", e => { const b = e.target.closest("[data-crm-merge]"); if (b) openMerge(id, b.dataset.crmMerge); });
    $("crm-merge-search").focus();
  }

  function openMerge(aId, bId) {
    const a = get(aId), b = get(bId);
    if (!a || !b) return notify("One of these contacts no longer exists");
    if (typeof openSidePanel !== "function") return;
    const filled = v => v !== "" && v !== null && v !== undefined;
    const rank = c => c.stage === "lost" ? -1 : PIPELINE.findIndex(s => s.id === c.stage);
    const first = k => k === "stage" && rank(b) > rank(a) ? "b" : "a";
    const stopped = a.optedOut || b.optedOut, show = (k, c) => k === "dealValue" ? dealText(c) : mergeText(k, c[k]);
    const differ = MERGE_FIELDS.filter(([k]) => !(/^followUp/.test(k) && (a.followUpDone || b.followUpDone)) && filled(a[k]) && filled(b[k]) && show(k, a).trim() !== show(k, b).trim() && !(k === "stage" && stopped));
    openSidePanel("Merge two contacts", `
      <p class="sub">${escH(a.name)} and ${escH(b.name)} become one contact. Tags, notes and history of both are kept.</p>
      ${stopped ? '<p class="out-warn">One of them is opted out, so the merged contact stays opted out.</p>' : ""}
      ${differ.map(([k, label]) => `<fieldset class="crm-merge-field"><legend>${label}</legend>${[["a", a], ["b", b]].map(([side, c]) =>
        `<label class="out-pick"><input type="radio" name="crm-merge-${k}" value="${side}"${side === first(k) ? " checked" : ""}><span>${escH(show(k, c))}</span></label>`).join("")}</fieldset>`).join("")
        || '<p class="sub">Their details do not disagree, so there is nothing to choose.</p>'}
      <div class="out-links"><button type="button" class="btn" id="crm-merge-go">Merge</button><button type="button" class="ghost" data-side-close>Cancel</button></div>`, { key: "crm-merge" });
    $("crm-merge-go").addEventListener("click", async () => {
      const picks = {};
      for (const [k] of differ) picks[k] = document.querySelector(`input[name="crm-merge-${k}"]:checked`)?.value || "a";
      const res = mergeContacts(aId, bId, picks);
      if (!res) return notify("These contacts could not be merged. Reload the page and try again");
      await closeSidePanel(true);
      openContact(res.contact.id);
      notify("Merged into " + res.contact.name, res.undo);
    });
  }

  // A link typed without https:// is completed. "" means empty, null means it is not a web address.
  function readLink(v) {
    const text = String(v || "").trim();
    if (!text) return "";
    return webUrl(/^[a-z][a-z0-9+.-]*:/i.test(text) ? text : "https://" + text) || null;
  }

  // Reads the shared fields of the Add and Edit forms. Returns null after pointing at the first field that is wrong.
  function readContactForm(prefix, wrong) {
    const val = k => ($(prefix + k)?.value || "").trim(), at = (k, msg) => { const d = $(prefix + k)?.closest("details"); if (d) d.open = true; wrong(msg); $(prefix + k)?.focus(); return null; };
    const email = val("email"), phone = val("phone"), handle = val("handle"), dealValue = parseDealValue($(prefix + "deal-value")?.value ?? $(prefix + "deal")?.value);
    const website = readLink(val("website")), profileUrl = readLink(val("profile"));
    if (!val("name") && !email && !handle && !phone) return at("name", "Add at least a name, email, phone number, or handle");
    if (!emailOk(email)) return at("email", "Check the email address. It should look like name@brand.com");
    if (!phoneOk(phone)) return at("phone", "Check the phone number. Use digits, with the country code first");
    if (dealValue === undefined) return at($(prefix + "deal-value") ? "deal-value" : "deal", "Enter 0 or more for the deal value, or leave it blank");
    if (website === null) return at("website", "Check the website. It should look like brand.com");
    if (profileUrl === null) return at("profile", "Check the profile link. It should look like instagram.com/brand");
    return {
      name: val("name") || handle || email || phone, email, phone, handle, dealValue, website, profileUrl, channel: val("channel") || "Instagram", person: val("person"), owner: val("owner"),
      utmSource: val("utm-source"), utmCampaign: val("utm-campaign"), funnelName: val("funnel"), tags: [...new Set(val("tags").split(",").map(t => t.trim()).filter(Boolean))],
      currency: dealValue === null ? "" : codeOf(val("currency")) || crmPrefs().currency,
      custom: Object.fromEntries(crmPrefs().fields.map(f => [f.id, val("own-" + f.id)]))
    };
  }

  const channelOptions = now => (CHANNELS.includes(now) || !now ? CHANNELS : [now, ...CHANNELS]).map(x => `<option${x === now ? " selected" : ""}>${escH(x)}</option>`).join("");
  const stageOptions = now => STAGES.map(s => `<option value="${s.id}"${now === s.id ? " selected" : ""}>${escH(s.label)}</option>`).join("");

  function mount() {
    const sec = $("s-contacts");
    if (!sec || $("crm-mounted")) return;
    sec.innerHTML = `
      <div id="crm-mounted">
        <div class="pagehead">
          <div>
            <h1 class="pagetitle">Contacts</h1>
          </div>
          <div class="crm-head-acts">
            <button type="button" class="btn" id="crm-add-toggle" aria-controls="crm-add-form" aria-expanded="false">Add contact</button>
            <details class="ad-menu" id="crm-data-tools">
              <summary class="ghost" aria-label="More for Contacts" title="More actions">${DOTS}</summary>
              <div class="ad-menu-list">
                <button type="button" id="crm-guide-btn" aria-controls="crm-sources" aria-expanded="false">Where contacts come from</button>
                <button type="button" id="crm-select-btn">Select contacts</button>
                <button type="button" id="crm-sync-btn">Bring in everyone I talked to</button>
                <button type="button" id="crm-import-btn" aria-describedby="crm-import-status">Import a file</button>
                <button type="button" id="crm-paste-btn">Paste a list</button>
                <button type="button" id="crm-export-btn" aria-describedby="crm-export-scope">Export all contacts</button>
                <span class="sr-only" id="crm-export-scope"></span>
                <button type="button" id="crm-fields-btn">Currency and own fields</button>
              </div>
            </details>
            <input type="file" id="crm-import-file" accept=".csv,.tsv,.txt,.vcf,text/csv,text/vcard,text/x-vcard" class="sr-file" tabindex="-1" aria-label="Import a contacts file">
          </div>
        </div>
        <form class="workspace-form-band" id="crm-add-form" novalidate hidden>
          <h2>Add contact</h2>
          <div class="mod-form-grid">
            <div><label class="flabel" for="crm-name">Name</label><input id="crm-name" placeholder="Amina Khan" required></div>
            <div><label class="flabel" for="crm-email">Email</label><input id="crm-email" type="email" placeholder="name@brand.com"></div>
            <div><label class="flabel" for="crm-phone">Phone / WhatsApp</label><input id="crm-phone" type="tel" placeholder="+92 300 5550192"></div>
            <div><label class="flabel" for="crm-handle">Social handle</label><input id="crm-handle" placeholder="@aminakhan"></div>
          </div>
          <details class="out-more"><summary>More details</summary>
            <div class="mod-form-grid">
            <div><label class="flabel" for="crm-channel">Primary channel</label>
              <select id="crm-channel">${channelOptions("")}</select>
            </div>
            <div><label class="flabel" for="crm-stage">Pipeline stage</label>
              <select id="crm-stage">${stageOptions("lead")}</select>
            </div>
            <div><label class="flabel" for="crm-deal-value">Deal value</label><div class="crm-money"><input id="crm-deal-value" type="number" min="0" step="0.01" inputmode="decimal" placeholder="1200"><select id="crm-currency" aria-label="Currency"></select></div></div>
            <div><label class="flabel" for="crm-next">Next follow-up</label><input id="crm-next" type="date"></div>
            <div><label class="flabel" for="crm-tags">Tags</label><input id="crm-tags" placeholder="agency, hot-lead"></div>
            <div><label class="flabel" for="crm-note">Note</label><textarea id="crm-note" rows="2" maxlength="2000" placeholder="What they asked for"></textarea></div>
              <div><label class="flabel" for="crm-person">Person or company</label><input id="crm-person" placeholder="Bright Cafe"></div>
              <div><label class="flabel" for="crm-website">Website</label><input id="crm-website" inputmode="url" placeholder="brand.com"></div>
              <div><label class="flabel" for="crm-profile">Profile link</label><input id="crm-profile" inputmode="url" placeholder="instagram.com/brand"></div>
              <div><label class="flabel" for="crm-owner">Owner</label><select id="crm-owner"></select></div>
              <div><label class="flabel" for="crm-utm-source">UTM source</label><input id="crm-utm-source" placeholder="instagram"></div>
              <div><label class="flabel" for="crm-utm-campaign">UTM campaign</label><input id="crm-utm-campaign" list="crm-campaign-list" placeholder="q1-launch"></div>
              <div><label class="flabel" for="crm-funnel">Funnel / site</label><input id="crm-funnel" list="crm-funnel-list" placeholder="Lead Magnet Funnel"></div>
            </div>
            <div class="mod-form-grid" id="crm-own-fields"></div>
          </details>
          <datalist id="crm-campaign-list"></datalist>
          <datalist id="crm-funnel-list"></datalist>
          <div class="row mt3">
            <button type="submit" class="btn" aria-describedby="crm-add-error">Save contact</button>
            <button type="button" class="ghost" id="crm-add-cancel">Cancel</button>
          </div>
          <p class="hintline mt2" id="crm-add-error" role="alert" hidden></p>
        </form>
        <p class="hintline" id="crm-import-status" role="status" hidden></p>
        <section class="v-sheet" id="crm-sources" aria-labelledby="crm-sources-title" hidden></section>
        <div class="crm-todo">
          <div id="crm-due" hidden></div>
          <div id="crm-twins" hidden></div>
        </div>
        <div class="crm-bar">
          <div class="toolbar" id="crm-toolbar">
            <input id="crm-search" type="search" placeholder="Search contacts" aria-label="Search contacts">
            <select id="crm-stage-filter" aria-label="Filter contacts by stage">
              <option value="">All stages</option>
              ${stageOptions("")}
            </select>
            <details class="ad-menu" id="crm-filter">
              <summary class="ghost">Filter<span id="crm-filter-n"></span></summary>
              <div class="ad-menu-list crm-filter-list">
                <label class="crm-filter-row"><span>Stage</span></label>
                <label class="crm-filter-row"><span>Sort by</span></label>
                <label class="crm-filter-row"><span>Came from</span><select id="crm-source-filter"></select></label>
                <label class="crm-filter-row"><span>Tag</span><select id="crm-tag-filter"></select></label>
                <label class="crm-filter-row"><span>Owner</span><select id="crm-owner-filter"></select></label>
                <label class="crm-filter-row"><span>Funnel</span><select id="crm-funnel-filter" hidden></select></label>
                <label class="crm-filter-row"><span>Follow-up, lost and clean up</span><select id="crm-more-filter"></select></label>
                <div class="crm-filter-end"><button type="button" class="btn" id="crm-filter-done">Show contacts</button></div>
              </div>
            </details>
            <select id="crm-sort" aria-label="Sort contacts">
              <option value="">Newest first</option>
              <option value="updated">Last changed</option>
              <option value="follow">Next step</option>
              <option value="deal">Deal value</option>
              <option value="name">Name</option>
            </select>
          </div>
          <div class="crm-view-toggle" id="crm-view-toggle" role="group" aria-label="Contacts view">
            <button type="button" id="crm-view-list" data-gesture="queue" data-crm-view="list" aria-pressed="true" class="is-active">${ico("list")}List</button>
            <button type="button" id="crm-view-pipeline" data-gesture="analytics" data-crm-view="pipeline" aria-pressed="false">${ico("board")}Pipeline</button>
          </div>
        </div>
        <div class="crm-chips" id="crm-views" role="group" aria-label="Saved filters" hidden></div>
        <div class="crm-chips" id="crm-chips" role="group" aria-label="Filters that are on" hidden></div>
        <div class="crm-line" id="crm-line">
          <label class="crm-check" id="crm-every-wrap"><input type="checkbox" id="crm-every" aria-label="Pick everyone in this list"></label>
          <span class="resultcount" id="crm-count" role="status"></span>
          <button type="button" class="plain" id="crm-rename" hidden>Rename</button>
          <button type="button" class="plain" id="crm-keep" hidden></button>
          <div class="crm-bulk" id="crm-bulk" role="group" aria-label="Change the picked contacts" hidden></div>
          <p id="crm-kpis"></p>
        </div>
        <div id="crm-pipeline-wrap" hidden>
          <div id="crm-pipeline-empty" hidden></div>
          <p class="sr-only" id="crm-board-help">Drag a card to another stage. With the keyboard, use the arrow keys on its handle.</p>
          <div class="crm-kanban" id="crm-kanban" role="region" aria-label="Contact pipeline"></div>
        </div>
        <div class="mod-split" id="crm-workspace">
          <div id="crm-list-card">
            <h2 class="sr-only">All contacts</h2>
            <div class="list v-rows" id="crm-list"></div>
          </div>
          <section class="v-sheet" id="crm-detail" aria-label="Contact details"></section>
        </div>
      </div>
    `;

    $("crm-sync-btn").addEventListener("click", syncFromWorkspace);
    $("crm-export-btn").addEventListener("click", () => exportMatchingContacts());
    $("crm-import-btn").addEventListener("click", () => useWay("file"));
    $("crm-paste-btn").addEventListener("click", openPaste);
    $("crm-fields-btn").addEventListener("click", openFields);
    $("crm-guide-btn").addEventListener("click", () => { guideOpen = !guideOpen; renderGuide(); if (guideOpen) $("crm-guide-close")?.focus(); });
    $("crm-sources").addEventListener("click", e => {
      const go = e.target.closest("[data-crm-way]"), from = e.target.closest("[data-crm-from]");
      if (go) return useWay(go.dataset.crmWay);
      if (from) return showWay(from.dataset.crmFrom);
      if (e.target.closest("#crm-guide-close")) { guideOpen = false; renderGuide(); $("crm-data-tools").querySelector("summary").focus(); }
    });
    $("crm-select-btn").addEventListener("click", () => {
      if (activeView !== "list") setView("list");
      detailOpen = false;
      syncDetail();
      picking = true;
      paintPicked();
    });
    $("crm-filter-done").addEventListener("click", () => { $("crm-filter").open = false; });
    // On a phone the stage and the order are inside Filter, so the list starts higher.
    const narrow = window.matchMedia?.("(max-width:760px)"), seats = [...sec.querySelectorAll(".crm-filter-row")];
    const seat = () => {
      if (narrow.matches) { seats[0].append($("crm-stage-filter")); seats[1].append($("crm-sort")); }
      else { $("crm-filter").before($("crm-stage-filter")); $("crm-filter").after($("crm-sort")); }
      paintChips();
    };
    if (seats.length > 1 && narrow?.addEventListener) { seat(); narrow.addEventListener("change", seat); }
    // Menus close after a choice, on Escape, on a click somewhere else and when the keyboard moves on.
    sec.addEventListener("focusout", e => { const menu = e.target.closest?.("details.ad-menu[open]"); if (menu && e.relatedTarget && !menu.contains(e.relatedTarget)) menu.open = false; });
    $("crm-data-tools").addEventListener("click", e => { if (e.target.closest("button")) $("crm-data-tools").open = false; });
    sec.addEventListener("keydown", e => {
      const menu = e.key === "Escape" && !e.defaultPrevented && (e.target.closest("details.ad-menu[open]") || sec.querySelector("details.ad-menu[open]"));
      if (menu) { e.preventDefault(); e.stopPropagation(); menu.open = false; menu.querySelector("summary").focus(); }
    });
    document.addEventListener("pointerdown", e => { for (const menu of sec.querySelectorAll("details.ad-menu[open]")) if (!menu.contains(e.target)) menu.open = false; });
    sec.addEventListener("keydown", e => {
      if (e.key !== "Escape" || e.defaultPrevented || activeView !== "pipeline" || !detailOpen) return;
      e.preventDefault();
      $("crm-back").click();
    });
    $("crm-chips").addEventListener("click", e => {
      const b = e.target.closest("[data-crm-unfilter]");
      if (!b) return;
      if (!b.dataset.crmUnfilter) return clearFilters();
      $(b.dataset.crmUnfilter).value = "";
      refilter();
      ($("crm-chips").querySelector("button") || $("crm-search")).focus();
    });
    $("crm-views").addEventListener("click", e => { const b = e.target.closest("[data-crm-saved]"); if (b) showView(b.dataset.crmSaved); });
    $("crm-keep").addEventListener("click", keepView);
    $("crm-rename").addEventListener("click", renameView);
    $("crm-import-file").addEventListener("change", e => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      const card = /\.vcf$/i.test(file.name) || /vcard/i.test(file.type);
      if (file.size > MAX_CSV_BYTES * (card ? 6 : 1)) {
        const msg = card ? "This phone file is over the 30 MB limit. Export it again without photos." : "This CSV is over the 5 MB limit. Split it into smaller files and import each one.";
        setImportStatus(msg);
        notify(msg);
        return;
      }
      let beforeRead;
      try { beforeRead = localStorage.getItem(KEY); }
      catch {
        setImportStatus("Contacts not imported. Check that this browser allows storage, then choose the CSV again.");
        return;
      }
      const reader = new FileReader();
      reader.addEventListener("load", () => {
        const text = String(reader.result || "");
        if (!card && !/^\uFEFF?\s*BEGIN:VCARD/i.test(text)) return previewImport(text, beforeRead, file.name);
        const people = vcardPeople(text);
        if (!people.length) { setImportStatus("No contacts were found in this phone file"); return notify("No contacts were found in this phone file"); }
        setImportStatus("");
        openPicker({ title: "Import from a phone file", intro: count(people.length, "person", "people") + " in " + file.name + ". Pick who you want here.", people });
      });
      reader.addEventListener("error", () => {
        const msg = "Couldn't read that CSV file";
        setImportStatus(msg);
        notify(msg);
      });
      reader.readAsText(file);
    });

    $("crm-view-toggle").addEventListener("click", e => {
      const btn = e.target.closest("[data-crm-view]");
      if (btn) setView(btn.dataset.crmView);
    });
    $("crm-view-toggle").addEventListener("keydown", e => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      const next = activeView === "list" ? "pipeline" : "list";
      setView(next);
      $(next === "pipeline" ? "crm-view-pipeline" : "crm-view-list")?.focus();
    });

    // A new search starts from the first match again.
    const refilter = () => { detailOpen = false; listLimit = 200; render(); };
    $("crm-search").addEventListener("input", refilter);
    for (const id of ["crm-stage-filter", ...FILTERS, "crm-sort"]) $(id).addEventListener("change", refilter);
    // Coming back to Contacts later starts at the list, not at the last person.
    new MutationObserver(() => { if (!sec.classList.contains("active") && detailOpen) { detailOpen = false; syncDetail(); } }).observe(sec, { attributes: true, attributeFilter: ["class"] });

    const toggleAddForm = (open, focus = true) => {
      const form = $("crm-add-form");
      if (!open) menuOnTop(form, false);
      form.hidden = !open;
      if (open && window.innerWidth <= 760) menuOnTop(form, true);
      if (open) $("crm-owner").innerHTML = ownerOptions($("crm-owner").value);
      $("crm-add-toggle").setAttribute("aria-expanded", String(open));
      if (open) paintOwnFields();
      if (focus) $(open ? "crm-name" : "crm-add-toggle").focus();
    };
    toggleAdd = toggleAddForm;
    $("crm-add-toggle").addEventListener("click", () => toggleAddForm($("crm-add-form").hidden));
    $("crm-add-cancel").addEventListener("click", () => toggleAddForm(false));
    $("crm-add-form").addEventListener("sheet-close", () => toggleAddForm(false));
    $("crm-add-form").addEventListener("keydown", e => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      e.preventDefault();
      e.stopPropagation();
      toggleAddForm(false);
    });

    $("crm-add-form").addEventListener("submit", e => {
      e.preventDefault();
      const error = $("crm-add-error");
      const wrong = msg => { error.hidden = false; error.textContent = msg; };
      error.hidden = true;
      error.textContent = "";
      const fields = readContactForm("crm-", wrong);
      if (!fields) return;
      const stage = $("crm-stage").value || "lead", next = $("crm-next").value, note = $("crm-note").value.trim();
      const result = saveManualSource({ ...fields, source: "Manual entry", stage, optedOut: stage === "opted_out", followUpAt: next });
      if (!result.ok) {
        const message = {
          read: "We couldn’t read your contact list. Copy these details before reloading.",
          capacity: "Your list can hold up to 2,000 contacts. Back up your contacts before removing an entry.",
          quota: "Browser storage is full. Back up your data before freeing space, then try again.",
          write: "Check that this browser allows storage, then try again."
        };
        wrong("Contact not saved. " + message[result.reason]);
        return;
      }
      if (note) change(result.id, c => addEvent(c, "Note", note));
      const saved = get(result.id);
      if (saved?.optedOut) tellOutreach(saved, true);
      $("crm-add-form").reset();
      toggleAddForm(false);
      openContact(result.id);
      notify(!result.existed ? "Contact saved"
        : (saved?.name || "This person") + " was already in Contacts. Missing details were filled in" + (saved?.optedOut && stage !== "opted_out" ? ". They are still opted out" : ""));
    });

    $("crm-due").addEventListener("click", e => {
      if (!e.target.closest("#crm-show-due")) return;
      clearFilters(false);
      $("crm-more-filter").value = "due";
      $("crm-sort").value = "follow";
      setView("list");
      refilter();
      $("crm-list").querySelector("[data-crm-select]")?.focus();
    });

    $("crm-twins").addEventListener("click", e => {
      if (!e.target.closest("#crm-show-twins")) return;
      clearFilters(false);
      $("crm-more-filter").value = "twins";
      $("crm-sort").value = "name";
      setView("list");
      refilter();
      $("crm-list").querySelector("[data-crm-select]")?.focus();
    });

    $("crm-list").addEventListener("click", e => {
      if (e.target.closest("#crm-clear-filters")) return clearFilters();
      if (e.target.closest("#crm-empty-add")) return toggleAddForm(true);
      if (e.target.closest("#crm-empty-import")) return useWay("file");
      if (e.target.closest("#crm-empty-sync")) return syncFromWorkspace();
      if (e.target.closest("#crm-more-rows")) {
        const from = listLimit;
        listLimit += 200;
        render();
        $("crm-list").querySelectorAll(".item")[from]?.querySelector("[data-crm-select]")?.focus();
        return;
      }
      const btn = e.target.closest("[data-crm-select]");
      if (btn) openContact(btn.dataset.crmSelect, { revealFromOutside: false });
    });
    // Ticking a row with Shift held ticks everyone in between.
    $("crm-list").addEventListener("click", e => {
      const box = e.target.closest("[data-crm-pick]");
      if (!box) return;
      const ids = [...$("crm-list").querySelectorAll("[data-crm-pick]")].map(x => x.dataset.crmPick), at = ids.indexOf(box.dataset.crmPick), from = e.shiftKey ? ids.indexOf(lastPick) : -1;
      for (const id of from < 0 ? [ids[at]] : ids.slice(Math.min(at, from), Math.max(at, from) + 1)) if (box.checked) picked.add(id); else picked.delete(id);
      lastPick = ids[at];
      paintPicked();
    });
    $("crm-every").addEventListener("change", e => {
      const rows = matchingContacts();
      picked.clear();
      if (e.target.checked) rows.forEach(c => picked.add(c.id));
      paintPicked();
    });
    $("crm-bulk").addEventListener("change", e => {
      if (e.target.id === "crm-bulk-stage" && e.target.value) void bulk("stage", e.target.value);
    });
    $("crm-bulk").addEventListener("click", e => { const b = e.target.closest("[data-crm-bulk]"); if (b) { b.closest("details")?.removeAttribute("open"); void bulk(b.dataset.crmBulk); } });

    $("crm-pipeline-empty").addEventListener("click", e => {
      if (e.target.closest("#crm-clear-filters-board")) clearFilters();
    });

    const kanban = $("crm-kanban");
    let dropped = false;
    kanban.addEventListener("click", e => {
      if (dropped) return;
      const all = e.target.closest("[data-crm-see]");
      if (all) { $("crm-stage-filter").value = all.dataset.crmSee; setView("list"); refilter(); return $("crm-list").querySelector("[data-crm-select]")?.focus(); }
      const grip = e.target.closest("[data-crm-grip]");
      if (grip) return openCardMenu(grip);
      const card = e.target.closest("[data-crm-card]");
      if (card) openContact(card.dataset.crmCard, { revealFromOutside: false });
    });

    // The board moves like the posts on Today: the card is lifted, the others make room, and an empty place shows where it lands.
    kanban.addEventListener("pointerdown", e => {
      const card = e.target.closest("[data-crm-card]"), grip = e.target.closest("[data-crm-grip]");
      if (!card || e.button > 0 || (e.pointerType === "touch" ? !grip : e.target.closest("select, input, textarea, a"))) return;
      const id = card.dataset.crmCard, x0 = e.clientX, y0 = e.clientY, sortBy = SORTS[$("crm-sort").value], gap = 8;
      let x = x0, y = y0, lifted = false, cols, mine, room, spot = null, slot, copy, stopEdge, frame = 0, end = 0;
      const landing = (col, k) => k ? col.cards[k - 1].base + col.cards[k - 1].h + gap : col.first;
      const lift = () => {
        lifted = true;
        closeCardMenu();
        try { kanban.setPointerCapture(e.pointerId); } catch {}
        const view = kanban.getBoundingClientRect(), box = card.getBoundingClientRect(), left = kanban.scrollLeft - view.left;
        mine = { left: box.left + left, top: box.top - view.top, w: box.width, h: box.height, x: x0 - box.left, y: y0 - box.top };
        room = mine.h + gap;
        end = kanban.scrollWidth - kanban.clientWidth;
        // "base" is where each card stands once this one is taken out.
        cols = [...kanban.querySelectorAll("[data-crm-col]")].map(el => {
          const holder = el.querySelector(".crm-cards").getBoundingClientRect(), all = [...el.querySelectorAll("[data-crm-card]")], at = all.indexOf(card);
          const edge = el.getBoundingClientRect();
          return { el, y0: edge.top - view.top, y1: edge.bottom - view.top, mid: holder.left + left + holder.width / 2, left: holder.left + left, w: holder.width, first: holder.top - view.top,
            cards: all.filter(k => k !== card).map(k => { const q = k.getBoundingClientRect(), top = q.top - view.top; return { el: k, top, h: q.height, base: at >= 0 && all.indexOf(k) > at ? top - room : top }; }) };
        });
        kanban.style.setProperty("min-block-size", view.height + room + "px");
        slot = document.createElement("div");
        slot.className = "drop-slot";
        slot.setAttribute("aria-hidden", "true");
        slot.style.setProperty("height", mine.h + "px");
        kanban.appendChild(slot);
        copy = card.cloneNode(true);
        copy.removeAttribute("data-crm-card");
        copy.classList.add("crm-lift");
        copy.setAttribute("aria-hidden", "true");
        copy.inert = true;
        copy.style.setProperty("inline-size", mine.w + "px");
        $("crm-mounted").appendChild(copy);
        card.classList.add("is-dragging");
        kanban.classList.add("is-moving");
        for (const col of cols) for (const r of col.cards) r.el.classList.add("drag-shift");
        if (e.pointerType === "touch" && navigator.vibrate) try { navigator.vibrate(8); } catch {}
        stopEdge = typeof edgeScroll === "function" ? edgeScroll(() => y, place) : () => {};
        // Near a side edge the board scrolls on its own, so the last stages can be reached on a phone.
        const slide = () => {
          const r = kanban.getBoundingClientRect(), was = kanban.scrollLeft, step = x > Math.min(r.right, innerWidth) - 44 ? 8 : x < Math.max(r.left, 0) + 44 ? -8 : 0;
          if (step) { kanban.scrollLeft = Math.min(end, Math.max(0, was + step)); if (kanban.scrollLeft !== was) place(); }
          frame = requestAnimationFrame(slide);
        };
        frame = requestAnimationFrame(slide);
      };
      const place = () => {
        const view = kanban.getBoundingClientRect(), left = x - mine.x - view.left + kanban.scrollLeft, top = y - mine.y - view.top, mid = left + mine.w / 2;
        copy.style.setProperty("transform", `translate(${x - mine.x}px,${y - mine.y}px)`);
        card.style.setProperty("transform", `translate(${left - mine.left}px,${top - mine.top}px)`);
        // Lost and Opted out stand under each other, so between those two the height decides.
        const cy = top + mine.h / 2, far = c => Math.abs(c.mid - mid) * 100 + Math.max(0, c.y0 - cy, cy - c.y1);
        const col = cols.reduce((a, b) => far(b) < far(a) ? b : a), same = spot?.col === col, off = i => Math.abs(landing(col, i) - top);
        let k = same ? spot.k : 0;
        if (sortBy) { const me = { ...get(id), stage: col.el.dataset.crmCol }, next = col.cards.findIndex(r => { const c = get(r.el.dataset.crmCard); return c && sortBy(c, me) > 0; }); k = next < 0 ? col.cards.length : next; }
        else for (let i = 0; i <= col.cards.length; i++) if (off(i) < off(k) - (same ? 4 : 0)) k = i;
        if (same && k === spot.k) return;
        const from = spot;
        spot = { col, k };
        slot.style.setProperty("width", col.w + "px");
        slot.style.setProperty("transform", `translate(${col.left}px,${landing(col, k)}px)`);
        if (!from) { void slot.offsetHeight; slot.classList.add("on"); }
        for (const q of cols) {
          q.el.classList.toggle("is-dragover", q === col);
          q.cards.forEach((r, i) => { const shift = r.base - r.top + (q === col && i >= k ? room : 0); r.el.style.setProperty("transform", shift ? `translateY(${shift}px)` : ""); });
        }
      };
      const move = ev => {
        if (ev.pointerId !== e.pointerId) return;
        x = ev.clientX; y = ev.clientY;
        if (!lifted) { if (Math.hypot(x - x0, y - y0) < 4) return; lift(); }
        place();
      };
      const finish = drop => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", cancel);
        document.removeEventListener("keydown", esc, true);
        if (!lifted) return;
        stopEdge();
        cancelAnimationFrame(frame);
        dropped = true;
        setTimeout(() => { dropped = false; }, 0);
        slot.remove();
        copy.remove();
        kanban.classList.remove("is-moving");
        kanban.style.removeProperty("min-block-size");
        card.classList.remove("is-dragging");
        card.style.removeProperty("transform");
        for (const col of cols) { col.el.classList.remove("is-dragover"); for (const r of col.cards) { r.el.classList.remove("drag-shift"); r.el.style.removeProperty("transform"); } }
        if (!drop || !spot) return;
        const at = i => spot.col.cards[i]?.el.dataset.crmCard;
        void placeCard(id, spot.col.el.dataset.crmCol, { prev: at(spot.k - 1), next: at(spot.k) });
      };
      const up = ev => { if (ev.pointerId === e.pointerId) finish(true); }, cancel = ev => { if (ev.pointerId === e.pointerId) finish(false); };
      const esc = ev => { if (ev.key === "Escape" && lifted) { ev.preventDefault(); ev.stopPropagation(); finish(false); } };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", cancel);
      document.addEventListener("keydown", esc, true);
    });
    kanban.addEventListener("dragstart", e => e.preventDefault());
    kanban.addEventListener("scroll", boardEdge, { passive: true });
    window.addEventListener("resize", boardEdge);

    kanban.addEventListener("keydown", e => {
      const grip = e.target.closest("[data-crm-grip]");
      if (!grip || !/^Arrow(Left|Right|Up|Down)$/.test(e.key)) return;
      e.preventDefault();
      const c = get(grip.dataset.crmGrip);
      if (!c) return;
      const show = () => kanban.querySelector(`[data-crm-grip="${CSS.escape(c.id)}"]`)?.closest("[data-crm-card]").scrollIntoView({ block: "nearest", inline: "nearest" });
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        const next = STAGES[STAGES.findIndex(s => s.id === c.stage) + (e.key === "ArrowRight" ? 1 : -1)];
        if (next) void askMove(c.id, next.id, "Pipeline board").then(show);
        return;
      }
      const ids = [...grip.closest("[data-crm-col]").querySelectorAll("[data-crm-card]")].map(el => el.dataset.crmCard), at = ids.indexOf(c.id), to = at + (e.key === "ArrowUp" ? -1 : 1);
      if (to < 0 || to >= ids.length) return;
      ids.splice(at, 1);
      void placeCard(c.id, c.stage, { prev: ids[to - 1], next: ids[to] }).then(show);
    });

    const detail = $("crm-detail");
    detail.addEventListener("click", e => {
      if (e.target.closest("#crm-back")) {
        detailOpen = false;
        syncDetail();
        if (activeView === "pipeline") $("crm-kanban").querySelector(".is-selected")?.classList.remove("is-selected");
        const container = $(activeView === "pipeline" ? "crm-kanban" : "crm-list");
        const target = container.querySelector(`[data-crm-select="${CSS.escape(selectedId || "")}"]`) || $("crm-search");
        target.focus({ preventScroll: true });
        target.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
        return;
      }
      const at = sel => e.target.closest(sel);
      if (at("[data-crm-funnel]")) return void window.OmniSites?.openProject?.(at("[data-crm-funnel]").dataset.crmFunnel);
      const c = get(selectedId);
      if (!c) return;
      const ad = at("[data-crm-campaign]");
      if (ad) { window.OmniCampaigns.openCampaign(ad.dataset.crmCampaign, "results"); return; }
      const chat = at("[data-crm-chat]"), thread = at("[data-crm-thread]"), brand = at("[data-crm-brand]"), fresh = at("[data-crm-newchat]");
      if (fresh) {
        const c = contacts.find(x => String(x.id) === fresh.dataset.crmNewchat);
        if (c) window.OmniWhatsAppHub?.openChat({ name: c.name, phone: c.phone, contactId: c.id });
        return;
      }
      if (chat) {
        const x = inboxRows().find(r => String(r.id) === chat.dataset.crmChat);
        if (!x) return notify("This conversation was deleted");
        const kind = x.kind === "comment" ? "comment" : "dm";
        openSection(kind === "comment" ? "comments" : "inbox");
        openInboxChat(x.id, kind);
      } else if (thread) {
        void openThreadWith(thread.dataset.crmThread);
      } else if (brand) {
        if (typeof focusOutreachRecord === "function") focusOutreachRecord(brand.dataset.crmBrand, brand.dataset.brand);
      } else if (at("[data-crm-kind]")) {
        // The link opens by itself. The note box is ready for what was said.
        const kind = $("crm-note-kind");
        if (kind) kind.value = at("[data-crm-kind]").dataset.crmKind;
      } else if (at("[data-crm-write]")) {
        openMessage(c.id, at("[data-crm-write]").dataset.crmWrite);
      } else if (at("#crm-value-edit") || at("#crm-value-cancel")) {
        editingValue = Boolean(at("#crm-value-edit"));
        dropDraft(c.id, ["crm-value-now", "crm-value-currency"]);
        render();
        $(editingValue ? "crm-value-now" : "crm-value-edit")?.focus();
      } else if (at("[data-crm-edit]")) {
        $("crm-details-box").open = true;
        const el = $(at("[data-crm-edit]").dataset.crmEdit);
        el?.focus({ preventScroll: true });
        el?.scrollIntoView({ block: "center" });
      } else if (at("[data-crm-step-edit]")) {
        editingStep = at("[data-crm-step-edit]").dataset.crmStepEdit;
        dropDraft(c.id, ["crm-follow-date", "crm-follow-note"]);
        render();
        $("crm-follow-note")?.focus();
      } else if (at("#crm-step-cancel")) {
        editingStep = "";
        dropDraft(c.id, ["crm-follow-date", "crm-follow-note"]);
        render();
        $("crm-follow-note")?.focus();
      } else if (at("[data-crm-step-done]") || at("[data-crm-step-del]")) {
        const b = at("[data-crm-step-done]") || at("[data-crm-step-del]"), done = Boolean(b.dataset.crmStepDone), id = b.dataset.crmStepDone || b.dataset.crmStepDel;
        change(c.id, x => {
          const t = list(x.tasks).find(s => s.id === id);
          x.tasks = list(x.tasks).filter(s => s !== t);
          if (done && t) addEvent(x, "Follow-up", "Done: " + t.text);
        }, done ? "Step done" : "Step removed");
        $("crm-follow-note")?.focus();
      } else if (at("#crm-allow") || at("#crm-toggle-optout")) {
        void (c.optedOut ? askMove(c.id, lastStage(c), "Pipeline") : askMove(c.id, "opted_out", "Pipeline"));
      } else if (at("[data-crm-in]")) {
        const input = $("crm-follow-date");
        input.value = addDays(today(), Number(at("[data-crm-in]").dataset.crmIn));
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new Event("change", { bubbles: true }));
        saveFollowUp();
      } else if (at("#crm-follow-done") || at("#crm-follow-clear")) {
        const done = Boolean(at("#crm-follow-done"));
        dropDraft(c.id, ["crm-follow-date", "crm-follow-note"]);
        editingStep = "";
        change(c.id, x => {
          if (done) addEvent(x, "Follow-up", "Followed up" + (x.followUpNote ? ": " + x.followUpNote : ""));
          x.followUpDone = done;
          if (!done) { x.followUpAt = ""; x.followUpNote = ""; }
          nextStep(x);
        }, x => (done ? "Follow-up done" : "Reminder removed") + (followDay(x) ? ". Next one " + nearDay(followDay(x)) : ""));
        ($("crm-follow-note") || $("crm-detail-title"))?.focus();
      } else if (at("[data-crm-note-del]")) {
        const [when, i] = at("[data-crm-note-del]").dataset.crmNoteDel.split("|");
        change(c.id, x => { const n = Number(i); if (x.timeline[n]?.at === when) x.timeline.splice(n, 1); }, "Note deleted");
        $("crm-note-input")?.focus();
      } else if (at("#crm-timeline-more")) {
        timelineAll = true;
        render();
        $("crm-timeline")?.focus();
      } else if (at("[data-crm-twin]")) {
        openMerge(c.id, at("[data-crm-twin]").dataset.crmTwin);
      } else if (at("[data-crm-not-twin]")) {
        const other = at("[data-crm-not-twin]").dataset.crmNotTwin;
        change(c.id, x => { x.notDuplicateOf = [...new Set([...list(x.notDuplicateOf), other])]; }, "Kept as two people");
        $("crm-detail-title")?.focus();
      } else if (at("#crm-merge-with")) {
        openMergePicker(c.id);
      } else if (at("#crm-delete-btn")) {
        load();
        const row = get(c.id), i = contacts.indexOf(row);
        if (!row) return render();
        const next = contacts[i + 1] || contacts[i - 1];
        contacts.splice(i, 1);
        selectedId = next?.id || "";
        detailOpen = false;
        if (!save()) { load(); selectedId = row.id; render(); return; }
        drafts.delete(row.id);
        render();
        ($("crm-list").querySelector('[data-crm-select][aria-pressed="true"]') || $("crm-search"))?.focus({ preventScroll: true });
        notify(row.name + " deleted", () => putBack(row, i));
      }
    });

    detail.addEventListener("input", e => {
      const el = e.target;
      if (!el.id || !el.matches("input, textarea, select") || /^crm-(detail-stage|lost-why|wa-consent)$/.test(el.id) || !selectedId) return;
      const own = drafts.get(selectedId) || {};
      own[el.id] = el.value;
      drafts.set(selectedId, own);
      paintUnsaved();
    });

    detail.addEventListener("change", e => {
      const c = get(selectedId);
      if (c && e.target.id === "crm-detail-stage") void askMove(c.id, e.target.value, "Pipeline");
      else if (c && e.target.id === "crm-lost-why") sayWhyLost(c.id, e.target.value);
      else if (c && e.target.id === "crm-wa-consent") {
        const how = e.target.value;
        if (window.OmniWhatsAppInbox.setConsent([c.id], how)) notify(c.name + (how ? " can be on your broadcast list" : " is off your broadcast list"));
        $("crm-wa-consent")?.focus();
      }
      else if (c && e.target.id === "crm-ads-yes") {
        const yes = e.target.checked;
        change(c.id, x => { x.adsConsent = yes ? { at: new Date().toISOString(), how: "" } : { at: new Date().toISOString(), no: true }; }, yes ? "Agreed to ads, saved with today's date" : "No longer in lists for ads");
        $("crm-ads-yes")?.focus({ preventScroll: true });
      } else if (c && e.target.id === "crm-ads-how") { const how = e.target.value; change(c.id, x => { x.adsConsent = { ...x.adsConsent, how }; }); $("crm-ads-how")?.focus({ preventScroll: true }); }
    });

    detail.addEventListener("submit", e => {
      e.preventDefault();
      const c = get(selectedId);
      if (!c) return;
      if (e.target.id === "crm-follow-form") return saveFollowUp();
      if (e.target.id === "crm-value-form") {
        const dealValue = parseDealValue($("crm-value-now").value), currency = dealValue === null ? "" : codeOf($("crm-value-currency").value) || crmPrefs().currency;
        if (dealValue === undefined) { $("crm-value-now").focus(); return notify("Enter 0 or more for the deal value, or leave it blank"); }
        editingValue = false;
        dropDraft(c.id, ["crm-value-now", "crm-value-currency", "crm-detail-deal", "crm-detail-currency"]);
        if (c.dealValue === dealValue && (dealValue === null || currencyOf(c) === currency)) render();
        else if (!change(c.id, x => { x.dealValue = dealValue; x.currency = currency; addEvent(x, "Details", "Updated deal value " + (dealText(x) || "removed")); }, "Deal value saved")) { editingValue = true; render(); }
        $("crm-value-edit")?.focus();
        return;
      }
      if (e.target.id === "crm-edit-form") {
        const next = readContactForm("crm-detail-", notify);
        if (!next) return;
        const names = { name: "name", dealValue: "deal value", email: "email", phone: "phone", handle: "handle", channel: "channel", person: "person", website: "website", profileUrl: "profile link", owner: "owner" };
        const changes = Object.keys(names).filter(k => c[k] !== next[k]).map(k => k === "dealValue" ? "deal value " + (dealText(next) || "removed") : k === "name" ? "name, was " + c.name : names[k]);
        if (c.utmSource !== next.utmSource || c.utmCampaign !== next.utmCampaign || c.funnelName !== next.funnelName) changes.push("attribution");
        if (list(c.tags).join() !== next.tags.join()) changes.push("tags");
        if (c.dealValue === next.dealValue && valued(c) && currencyOf(c) !== currencyOf(next)) changes.push("currency, now " + next.currency);
        for (const f of crmPrefs().fields) if (String(customOf(c)[f.id] ?? "") !== next.custom[f.id]) changes.push(f.label);
        next.custom = { ...customOf(c), ...next.custom };
        const mine = drafts.get(c.id);
        dropDraft(c.id, Object.keys(mine || {}).filter(k => k.startsWith("crm-detail-")));
        if (!changes.length) { render(); return notify("Nothing to save. The details are the same"); }
        if (!change(c.id, x => {
          if (norm(x.funnelName) !== norm(next.funnelName)) x.funnelId = savedFunnels().find(p => norm(p.name) === norm(next.funnelName))?.id || "";
          if (!next.funnelName) delete x.funnelIds;
          keepOldNames(x, next);
          Object.assign(x, next);
          addEvent(x, "Details", "Updated " + changes.join(", "));
        }, "Contact details saved") && mine) { drafts.set(c.id, mine); render(); }
        return;
      }
      if (e.target.id === "crm-note-form") {
        const input = $("crm-note-input"), text = input?.value.trim(), kind = $("crm-note-kind")?.value;
        if (!text) return input?.focus();
        const mine = drafts.get(c.id);
        dropDraft(c.id, ["crm-note-input", "crm-note-kind"]);
        if (!change(c.id, x => addEvent(x, NOTE_KINDS.includes(kind) ? kind : "Note", text), "Note added") && mine) { drafts.set(c.id, mine); render(); }
        $("crm-note-input")?.focus();
      }
    });
  }

  function saveFollowUp() {
    const c = get(selectedId), date = $("crm-follow-date")?.value || "", note = ($("crm-follow-note")?.value || "").trim();
    if (!c) return;
    if (!date && !note) { $("crm-follow-note")?.focus(); return notify("Write what to do, or choose a day for the follow-up"); }
    if (date && (!isDay(date) || date < today())) { $("crm-follow-date")?.focus(); return notify("Choose today or a later day"); }
    const edit = editingStep;
    editingStep = "";
    dropDraft(c.id, ["crm-follow-date", "crm-follow-note"]);
    change(c.id, x => {
      const was = edit === "follow" && followDay(x) === date ? x.followUpAt : "";
      if (edit === "follow") { x.followUpAt = ""; x.followUpNote = ""; }
      else if (edit) x.tasks = list(x.tasks).filter(t => t.id !== edit);
      addStep(x, note, date);
      nextStep(x);
      if (was && x.followUpAt === date) x.followUpAt = was;
    }, date ? "Reminder set for " + dayText(date) : "Step saved");
    $("crm-follow-note")?.focus();
  }

  function dropDraft(id, keys) {
    const own = { ...drafts.get(id) };
    keys.forEach(k => delete own[k]);
    if (Object.keys(own).length) drafts.set(id, own); else drafts.delete(id);
  }

  function paintUnsaved() {
    const el = $("crm-unsaved");
    if (el) el.hidden = !Object.keys(drafts.get(selectedId) || {}).some(k => k.startsWith("crm-detail-"));
  }

  // Text that is not saved yet also survives a reload of this tab, but never outlives the contacts themselves.
  const DRAFT_KEY = "sm-crm-drafts";
  const addFields = () => [...$("crm-add-form").querySelectorAll("input[id], textarea[id], select[id]")];
  function keepDrafts() {
    try {
      const cleared = contacts.length ? localStorage.getItem(KEY) === null : !Object.keys(localStorage).some(k => /^(sm|wt)-/.test(k));
      const typed = addFields().some(el => el.tagName !== "SELECT" && el.value);
      if (cleared || (!drafts.size && !typed)) return sessionStorage.removeItem(DRAFT_KEY);
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify({
        drafts: [...drafts], selectedId, open: !$("crm-add-form").hidden,
        add: typed ? addFields().map(el => [el.id, el.value]) : []
      }));
    } catch { /* Storage is blocked or full. The text stays in the fields. */ }
  }
  function restoreDrafts() {
    try {
      const kept = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || "null");
      if (!kept) return;
      for (const [id, own] of list(kept.drafts)) if (get(id) && own && typeof own === "object") drafts.set(id, own);
      if (drafts.has(kept.selectedId)) selectedId = kept.selectedId;
      const add = new Map(list(kept.add));
      addFields().forEach(el => { if (add.has(el.id)) el.value = add.get(el.id); });
      if (add.size && kept.open) { $("crm-add-form").hidden = false; $("crm-owner").innerHTML = ownerOptions($("crm-owner").value); $("crm-add-toggle").setAttribute("aria-expanded", "true"); }
    } catch { /* Nothing to bring back. */ }
  }

  // In the list the person stands beside it. On the board they open over its right side. On a phone they take the whole page.
  function syncDetail() {
    const host = $("crm-mounted"), open = detailOpen && contacts.length > 0;
    if (!host) return;
    host.classList.toggle("is-detail", open);
    host.classList.toggle("is-board", activeView === "pipeline");
    $("crm-detail").hidden = !contacts.length || (activeView === "pipeline" && !open);
  }

  // The one thing to know about the next step: late, today or the day it is planned for.
  function followBadge(c) {
    const day = followDay(c);
    if (!day || c.optedOut) return "";
    return followUpDue(c) ? `<span class="crm-late">Follow up ${day < today() ? "was due " + escH(shortDay(day)) : "today"}</span>` : `<span>Follow up ${escH(nearDay(day))}</span>`;
  }

  const GRIP = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><g fill="currentColor"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></g></svg>';

  function renderKanban(filtered, total, useCents) {
    const emptyBox = $("crm-pipeline-empty"), none = total > 0 && !filtered.length;
    if (emptyBox) {
      emptyBox.hidden = !none;
      emptyBox.innerHTML = none ? '<div class="empty"><b>No matching contacts.</b> Try a different search or filter.<div class="emptyact"><button type="button" class="ghost" id="crm-clear-filters-board">Clear filters</button></div></div>' : "";
    }

    const kanban = $("crm-kanban");
    if (!kanban) return;
    closeCardMenu();
    kanban.hidden = none;
    const left = kanban.scrollLeft, sorted = Boolean($("crm-sort").value);
    const column = (st, most = 100) => {
      const colItems = filtered.filter(c => c.stage === st.id), sum = sumText(colItems.filter(valued), useCents);
      if (!sorted) colItems.sort(byBoard);
      return `
        <section class="crm-col" data-crm-col="${st.id}" aria-label="${escH(st.colLabel)} column">
          <div class="crm-col-head">
            <h3>${escH(st.colLabel)}</h3>
            <span class="crm-col-n" data-alive="count" data-alive-key="crm-n-${st.id}">${colItems.length}</span>
            <span class="crm-col-total" data-alive="count" data-alive-key="crm-sum-${st.id}">${escH(sum)}</span>
          </div>
          ${st.id === "lost" && colItems.length ? `<p class="crm-col-why">${escH(lostLine(colItems))}</p>` : ""}
          <div class="crm-cards">${colItems.length ? colItems.slice(0, most).map(c => {
            const isSel = detailOpen && c.id === selectedId, id = escH(c.id), foot = [valued(c) ? `<b class="crm-deal-value">${escH(dealText(c, useCents))}</b>` : "", followBadge(c) || (c.lostReason ? `<span>${escH(lostText(c.lostReason))}</span>` : "")].filter(Boolean).join("");
            return `
              <article class="crm-deal-card${isSel ? " is-selected" : ""}" data-crm-card="${id}" data-crm-stage="${escH(c.stage)}">
                <div class="crm-card-top">${face(c.name, c.channel, "s")}
                  <button type="button" class="crm-open" data-crm-select="${id}" data-fkey="crm-open-${id}" aria-pressed="${isSel}">${escH(c.name)}</button>
                  <button type="button" class="crm-grip" data-crm-grip="${id}" data-fkey="crm-grip-${id}" aria-haspopup="menu" aria-expanded="false" aria-describedby="crm-board-help" aria-label="Move ${escH(c.name)}, now in ${escH(st.label)}" title="Drag, or press for the stages">${GRIP}</button>
                </div>
                ${foot ? `<div class="crm-card-foot">${foot}</div>` : ""}
              </article>
            `;
          }).join("") + (colItems.length > most ? `<button type="button" class="plain" data-crm-see="${st.id}">Show all ${colItems.length} in the list</button>` : "") : '<p class="crm-col-none">No contacts</p>'}</div>
        </section>
      `;
    };
    kanban.innerHTML = STAGES.slice(0, -2).map(st => column(st)).join("") + `<div class="crm-col-ends">${STAGES.slice(-2).map(st => column(st, 5)).join("")}</div>`;
    kanban.scrollLeft = left;
    boardEdge();
  }

  // The side that still has stages fades out, so it is clear that the board scrolls.
  function boardEdge() {
    const el = $("crm-kanban"), room = el ? el.scrollWidth - el.clientWidth : 0;
    el?.classList.toggle("more-right", room - el.scrollLeft > 8);
    el?.classList.toggle("more-left", room > 8 && el.scrollLeft > 8);
  }

  function render() {
    mount();
    window.OmniReviews?.mount();
    // A repaint must not take the keyboard away from the control that was just used.
    const host = $("crm-mounted"), focused = host?.contains?.(document.activeElement) ? document.activeElement : null;
    const focusSel = !focused ? "" : focused.dataset?.fkey ? `[data-fkey="${CSS.escape(focused.dataset.fkey)}"]` : focused.id ? "#" + CSS.escape(focused.id) : "";
    const caret = focused && /^(INPUT|TEXTAREA)$/.test(focused.tagName) ? [focused.selectionStart, focused.selectionEnd] : null;
    renderAll();
    if (focusSel && !focused.isConnected) {
      const again = host.querySelector(focusSel);
      again?.focus({ preventScroll: true });
      if (again && caret && caret[0] !== null) try { again.setSelectionRange(caret[0], caret[1]); } catch {}
    }
  }

  function renderAll() {
    renderedContactSource = undefined;
    load(false, raw => { renderedContactSource = raw; });
    syncViewControls();
    refreshAttributionDatalists();
    refreshFunnelFilter();

    const navCount = $("nav-contacts");
    if (navCount) navCount.textContent = contacts.length ? String(contacts.length) : "";
    const sec = $("s-contacts");
    if (!sec || !$("crm-kpis")) return;
    const twins = duplicateIndex();
    refreshMoreFilter(twins);

    const statusEl = $("crm-import-status");
    if (statusEl) {
      statusEl.textContent = lastImportStatus;
      statusEl.hidden = !lastImportStatus;
    }

    const useCents = hasFractionalDeals(contacts), total = contacts.length, filtered = matchingContacts();
    // The sums belong to the people that are shown.
    const open = filtered.filter(c => !c.optedOut && valued(c) && ["lead", "qualified", "proposal"].includes(c.stage)), won = filtered.filter(c => c.stage === "customer" && valued(c));
    $("crm-kpis").innerHTML = [[open, "in open deals"], [won, "won"]].filter(x => x[0].length).map(([rows, what]) => `<span><b data-alive="count" data-alive-key="crm-${what}">${escH(sumText(rows, useCents))}</b> ${what}</span>`).join("");
    if ($("crm-stage-filter").value === "lost") $("crm-kpis").textContent = lostLine(filtered);

    const dueRows = dueFollowUps(), dueBox = $("crm-due");
    dueBox.hidden = !dueRows.length || $("crm-more-filter").value === "due";
    dueBox.innerHTML = dueBox.hidden ? "" : `<p><b>${escH(count(dueRows.length, "follow-up is due", "follow-ups are due"))}.</b> ${escH(dueRows.slice(0, 3).map(r => r.name).join(", ") + (dueRows.length > 3 ? " and " + (dueRows.length - 3) + " more" : ""))}</p>
      <button type="button" class="ghost small" id="crm-show-due">Show them</button>`;

    const twinBox = $("crm-twins");
    twinBox.hidden = !twins.size || $("crm-more-filter").value === "twins";
    twinBox.innerHTML = twinBox.hidden ? "" : `<p><b>${twins.size} contacts may be saved twice.</b> Compare them, then merge or keep both</p>
      <button type="button" class="ghost small" id="crm-show-twins">Review</button>`;

    const exporting = $("crm-export-btn");
    const hasFilter = Boolean($("crm-search").value.trim() || $("crm-stage-filter").value || FILTERS.some(id => $(id).value));
    exporting.textContent = hasFilter ? "Export matching contacts" : "Export all contacts";
    exporting.disabled = !filtered.length;
    $("crm-export-scope").textContent = filtered.length
      ? filtered.length + " " + (filtered.length === 1 ? "contact" : "contacts") + " in CSV"
      : "No contacts to export";
    $("crm-count").textContent = (filtered.length === total ? total : filtered.length + " of " + total) + " " + (total === 1 ? "contact" : "contacts");

    $("crm-filter-done").textContent = filtered.length ? "Show " + count(filtered.length, "contact", "contacts") : "No contacts match";

    // Someone who was opened stays open, even when a change moves them out of the current filter.
    const active = filtered.find(c => c.id === selectedId) || (detailOpen && get(selectedId)) || filtered[0] || null;
    if (active?.id !== selectedId) detailOpen = false;
    selectedId = active?.id || null;
    syncDetail();
    $("crm-toolbar").hidden = !total;
    $("crm-view-toggle").hidden = !total;
    $("crm-line").hidden = !filtered.length;
    $("crm-every-wrap").hidden = activeView !== "list";
    $("crm-add-toggle").hidden = !total && $("crm-add-form").hidden;
    paintChips(!filtered.length);
    paintViews();
    renderGuide();

    if (!filtered.length) {
      // The button does not bring in WhatsApp chats, so they do not count here.
      const waiting = total ? 0 : new Set(WAYS.filter(w => w.people && w.id !== "whatsapp").flatMap(w => waitingIn(w.id, createFinder()).map(p => p.key || p.name))).size;
      $("crm-list").innerHTML = total === 0
        ? `<div class="empty"><b>No contacts yet.</b> Add someone by hand or import a list.
          <div class="emptyact"><button type="button" class="btn" id="crm-empty-add">Add contact</button><button type="button" class="ghost" id="crm-empty-import">Import a file</button>${waiting ? '<button type="button" class="ghost v-quiet" id="crm-empty-sync">Bring in everyone I talked to</button>' : ""}</div></div>`
        : '<div class="empty"><b>No matching contacts.</b> Try a different search or filter.<div class="emptyact"><button type="button" class="ghost" id="crm-clear-filters">Clear filters</button></div></div>';
    } else {
      $("crm-list").innerHTML = filtered.slice(0, listLimit).map(c => {
        const id = escH(c.id), isActive = c.id === selectedId;
        const line = [escH([!sameHandle(c) && c.handle, c.email, c.phone].filter(Boolean)[0] || c.person || (c.handle ? c.channel : "No email, phone or handle")), followBadge(c), twins.has(c.id) ? "<span>Possible duplicate</span>" : ""].filter(Boolean).join('<i aria-hidden="true">·</i>');
        return `<div class="item crm-row${isActive ? " selected" : ""}">
          <label class="crm-face">${face(c.name, c.channel)}<input type="checkbox" data-crm-pick="${id}" data-fkey="crm-pick-${id}" aria-label="Pick ${escH(c.name)}"></label>
          <div class="v-row-main"><button type="button" class="crm-open" data-crm-select="${id}" data-fkey="crm-row-open-${id}" aria-pressed="${isActive}">${escH(c.name)}</button><span class="crm-row-line">${line}</span></div>
          ${stageMark(c)}<span class="crm-deal-value">${valued(c) ? escH(dealText(c, useCents)) : ""}</span></div>`;
      }).join("") + (filtered.length > listLimit ? `<div class="emptyact"><button type="button" class="ghost" id="crm-more-rows">Show ${Math.min(200, filtered.length - listLimit)} more</button></div>` : "");
    }
    const here = new Set(filtered.map(c => c.id));
    for (const id of [...picked]) if (!here.has(id)) picked.delete(id);
    paintPicked();

    if (activeView === "pipeline") renderKanban(filtered, total, useCents);

    window.OmniOverviewGrowth?.refresh();
    if (!active) { $("crm-detail").innerHTML = ""; $("crm-detail").hidden = true; return; }
    renderDetail(active, twins, useCents);
  }

  const whenText = at => {
    const t = new Date(at);
    return isDay(at) || Number.isNaN(t.getTime()) ? shortDay(at) : shortDay(at) + ", " + t.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  };
  const newestStep = (a, b) => (a.day || "9999").localeCompare(b.day || "9999");

  // The next step and the ones after it. A tick marks a step as done, its words open it for a change.
  function stepsOf(c) {
    const day = followDay(c), steps = day ? [{ id: "follow", text: c.followUpNote || "Follow up", day }] : [];
    return steps.concat(list(c.tasks).map(t => ({ id: t.id, text: t.text, day: t.due || "" })).sort(newestStep));
  }
  function stepsBox(c) {
    if (c.optedOut) return "";
    const steps = stepsOf(c), edit = steps.find(s => s.id === editingStep);
    if (!edit) editingStep = "";
    const row = s => {
      const late = s.day && s.day <= today(), done = s.id === "follow" ? 'id="crm-follow-done"' : `data-crm-step-done="${escH(s.id)}"`;
      return `<li><button type="button" class="crm-tick" ${done} aria-label="Mark as done: ${escH(s.text)}" title="Mark as done">${ico("check", 14)}</button>
        <button type="button" class="crm-step" data-crm-step-edit="${escH(s.id)}" data-fkey="crm-step-${escH(s.id)}" title="Change this step">${escH(s.text)}</button>
        <span class="${late ? "crm-late" : "crm-when"}">${s.day ? escH(s.day < today() ? "Was due " + shortDay(s.day) : nearDay(s.day).replace(/^t/, "T")) : ""}</span></li>`;
    };
    const remove = !edit ? "" : edit.id === "follow" ? '<button type="button" class="plain" id="crm-follow-clear">Remove</button>' : `<button type="button" class="plain" data-crm-step-del="${escH(edit.id)}">Remove</button>`;
    return `<section class="crm-part" aria-labelledby="crm-steps-title"><h3 id="crm-steps-title">Next step</h3>
      ${steps.length ? `<ul class="crm-steps">${steps.filter(s => s !== edit).map(row).join("")}</ul>` : ""}
      <form class="crm-follow" id="crm-follow-form" novalidate>
        <input id="crm-follow-note" maxlength="300" value="${escH(edit?.text || "")}" placeholder="${steps.length ? "Another step" : "Send the price list"}" aria-label="What to do">
        <input id="crm-follow-date" type="date" min="${today()}" value="${escH(edit?.day || "")}" aria-label="Day to remind you">
        <button type="submit" class="ghost" id="crm-follow-save">${edit ? "Save" : "Add"}</button>
      </form>
      ${edit ? `<div class="crm-words">${remove}<button type="button" class="plain" id="crm-step-cancel">Cancel</button></div>`
        : steps.length ? "" : '<div class="crm-words"><span>Remind me</span><button type="button" class="plain" data-crm-in="1">tomorrow</button><button type="button" class="plain" data-crm-in="3">in 3 days</button><button type="button" class="plain" data-crm-in="7">in a week</button></div>'}
    </section>`;
  }

  function renderDetail(active, twins, useCents) {
    const events = historyOf(active), shown = timelineAll ? events : events.slice(0, 12), fold = $("crm-details-box");
    const same = $("crm-detail").dataset.id === active.id, foldOpen = same && fold?.open || Object.keys(drafts.get(active.id) || {}).some(k => k.startsWith("crm-detail-"));
    const field = (id, label, value, attrs = "") => `<div><label class="flabel" for="crm-detail-${id}">${label}</label><input id="crm-detail-${id}" value="${escH(value)}"${attrs}></div>`;
    const under = [active.person !== active.name && active.person, !sameHandle(active) && active.handle, active.email, active.phone].filter(Boolean).slice(0, 2);
    if (!same) editingValue = false;
    $("crm-detail").dataset.id = active.id;
    $("crm-detail").innerHTML = `
      <button type="button" id="crm-back" class="plain">${ico("back")}${activeView === "pipeline" ? "Back to pipeline" : "Back to contacts"}</button>
      <header class="crm-person">${face(active.name, active.channel, "l")}
        <div><h2 id="crm-detail-title" class="task-target" tabindex="-1">${escH(active.name)}</h2>
          ${under.length ? `<p class="crm-under">${under.map(x => `<span>${escH(x)}</span>`).join("")}</p>` : ""}</div>
      </header>
      <div class="crm-deal-line"><select id="crm-detail-stage" aria-label="Stage of ${escH(active.name)}">${stageOptions(active.stage)}</select>
        ${editingValue ? "" : `<button type="button" class="plain crm-value" id="crm-value-edit" title="Change the deal value">${valued(active) ? escH("Deal " + dealText(active, useCents)) : "Add a deal value"}</button>`}</div>
      ${editingValue ? `<form class="crm-value-form" id="crm-value-form" novalidate><input id="crm-value-now" type="number" min="0" step="0.01" inputmode="decimal" aria-label="Deal value" value="${escH(valued(active) ? active.dealValue : "")}"><select id="crm-value-currency" aria-label="Currency">${currencyOptions(valued(active) ? currencyOf(active) : crmPrefs().currency)}</select><button type="submit" class="btn">Save</button><button type="button" class="plain" id="crm-value-cancel">Cancel</button></form>` : ""}
      ${active.stage === "lost" ? `<label class="crm-why"><span>Why it was lost</span><select id="crm-lost-why"><option value="">No reason yet</option>${(LOST.some(x => x[0] === active.lostReason) || !active.lostReason ? LOST : [...LOST, [active.lostReason, active.lostReason]]).map(([v, label]) => `<option value="${escH(v)}"${v === active.lostReason ? " selected" : ""}>${escH(label)}</option>`).join("")}</select></label>` : ""}
      ${stepsBox(active)}
      ${actionBar(active)}
      ${consentLine(active)}
      ${twinsOf(active, twins).map(([c, why]) => `<div class="v-soft crm-note-box"><p><b>Possible duplicate:</b> ${escH([c.name, !sameHandle(c) && c.handle, c.phone || c.email].filter(Boolean).join(", "))}. ${why === "same name" ? "Only the name matches, so check that it is the same person." : "It has the " + escH(why) + "."}</p>
        <div class="crm-actions"><button type="button" class="ghost small" data-crm-twin="${escH(c.id)}">Compare and merge</button><button type="button" class="plain" data-crm-not-twin="${escH(c.id)}">Not the same person</button></div></div>`).join("")}
      <section class="crm-part" aria-labelledby="crm-from-title"><h3 id="crm-from-title">Came from</h3>
        <ul class="crm-from">${originRows(active).map(([where, what, button, at, way]) => `<li>${ico(WAYS.find(w => w.id === way)?.icon || (ICONS[way] ? way : "other"))}<span><b>${escH(where)}</b>${[what, shortDay(at)].filter(Boolean).map(x => ", " + escH(x)).join("")}</span>${button}</li>`).join("")}</ul></section>
      ${window.OmniAdExtras?.contactHTML(active) || ""}
      <section class="crm-part" aria-labelledby="crm-notes-title"><h3 id="crm-notes-title">Notes and history</h3>
        <form class="crm-note-form" id="crm-note-form">
          <textarea id="crm-note-input" rows="2" maxlength="2000" placeholder="What did you talk about?" aria-label="New note"></textarea>
          <div class="crm-actions"><select id="crm-note-kind" aria-label="Kind of note">${NOTE_KINDS.map(k => `<option>${k}</option>`).join("")}</select><button type="submit" class="ghost">Add note</button></div>
        </form>
        <ul class="crm-timeline" id="crm-timeline" tabindex="-1" aria-label="History, newest first">
          ${shown.map(ev => `<li${ev.own ? ' class="is-own"' : ""}>${ico(ev.icon)}<div><p class="crm-when">${escH([ev.where, whenText(ev.at)].filter(Boolean).join(", "))}</p><p class="crm-event">${escH(ev.text)}</p></div>${ev.open ? `<button type="button" class="plain" ${ev.open} aria-label="Open it in ${escH(ev.icon === "whatsapp" ? "WhatsApp" : ev.icon === "comment" ? "Comments" : ev.icon === "send" ? "Brand outreach" : "Messages")}">Open</button>` : ev.del ? `<button type="button" class="plain" data-crm-note-del="${escH(ev.del)}" aria-label="Delete this note">Delete</button>` : ""}</li>`).join("")}
        </ul>
        ${events.length > shown.length ? `<button type="button" class="plain" id="crm-timeline-more">Show all ${events.length}</button>` : ""}
      </section>
      <details class="crm-fold" id="crm-details-box"${foldOpen ? " open" : ""}><summary>Details</summary>
      <form id="crm-edit-form" novalidate>
        <div class="mod-form-grid">
          ${field("name", "Name", active.name)}
          ${field("person", "Person or company", active.person)}
          ${field("email", "Email", active.email, ' type="email"')}
          ${field("phone", "Phone / WhatsApp", active.phone, ' type="tel" placeholder="+92 300 5550192"')}
          ${field("handle", "Handle", active.handle, ' placeholder="@name"')}
          <div><label class="flabel" for="crm-detail-channel">Primary channel</label><select id="crm-detail-channel">${channelOptions(active.channel)}</select></div>
          <div><label class="flabel" for="crm-detail-deal">Deal value</label><div class="crm-money"><input id="crm-detail-deal" type="number" min="0" step="0.01" inputmode="decimal" value="${escH(valued(active) ? active.dealValue : "")}"><select id="crm-detail-currency" aria-label="Currency">${currencyOptions(valued(active) ? currencyOf(active) : crmPrefs().currency)}</select></div></div>
          ${field("tags", "Tags", (active.tags || []).join(", "), ' placeholder="agency, hot-lead"')}
          <div><label class="flabel" for="crm-detail-owner">Owner</label><select id="crm-detail-owner">${ownerOptions(active.owner)}</select></div>
          ${field("website", "Website", active.website, ' inputmode="url" placeholder="brand.com"')}
          ${field("profile", "Profile link", active.profileUrl, ' inputmode="url"')}
          ${field("utm-source", "UTM source", active.utmSource)}
          ${field("utm-campaign", "UTM campaign", active.utmCampaign, ' list="crm-campaign-list"')}
          ${field("funnel", "Funnel / site", active.funnelName, ' list="crm-funnel-list"')}
          ${ownInputs("crm-detail-", customOf(active))}
        </div>
        <p class="out-warn" id="crm-unsaved" role="status" hidden>You have changes that are not saved yet.</p>
        <button type="submit" class="ghost" id="crm-save-detail-btn">Save details</button>
      </form></details>
    `;
    if (!same) $("crm-detail").scrollTop = 0;
    for (const [id, value] of Object.entries(drafts.get(active.id) || {})) if ($(id)) $(id).value = value;
    paintUnsaved();
  }

  window.OmniContacts = {
    handleIn,
    samePhone: (a, b) => samePhone(phoneDigits(a), phoneDigits(b)),
    dealText,
    sumText,
    currencyOf,
    load,
    upsert,
    saveManualSource,
    addToFunnel,
    createFinder,
    funnelContacts,
    hasFunnel,
    renameFunnel,
    showFunnel,
    openContact,
    render,
    syncFromWorkspace,
    exportCsv,
    importCsvText,
    setView,
    moveStage,
    get,
    saveFromOutreach,
    outreachOptOut,
    dueFollowUps,
    mergeContacts,
    addPeople: addReadPeople,
    setAdsConsent,
    csv: { parse: parseCsv, columns: csvColumns, people: csvPeople }
  };
  render();
  restoreDrafts();
  if (drafts.size) render();
  window.addEventListener("pagehide", keepDrafts);
  document.addEventListener("visibilitychange", () => { if (document.hidden) keepDrafts(); });
  // Outreach can paint before this file has loaded. Its links to contacts need one more look.
  if ($("s-outreach")?.classList?.contains("active") && typeof renderOutreach === "function") renderOutreach();
})();
