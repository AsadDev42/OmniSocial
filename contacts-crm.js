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
    { id: "opted_out", label: "Opted out", colLabel: "Opted out (DNC)", cls: "danger" }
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
    "notes"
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
    allsources: "sources"
  };
  // What a CSV column can become, in the words of the form.
  const IMPORT_FIELDS = [
    ["", "Do not import"], ["name", "Name"], ["firstName", "First name"], ["lastName", "Last name"], ["contact", "Email or phone"], ["email", "Email"],
    ["phone", "Phone"], ["handle", "Social handle"], ["person", "Person or company"], ["website", "Website"], ["profileUrl", "Profile link"], ["channel", "Channel"],
    ["stage", "Stage"], ["dealValue", "Deal value"], ["tags", "Tags"], ["owner", "Owner"], ["note", "Note"], ["followUpAt", "Next follow-up date"],
    ["followUpNote", "Follow-up note"], ["source", "Source"], ["sources", "All sources"], ["optedOut", "Opted out"], ["utmSource", "UTM source"],
    ["utmCampaign", "UTM campaign"], ["funnelName", "Funnel"], ["sourcePage", "Page"], ["variant", "Page version"]
  ];
  const CHANNELS = ["Instagram", "WhatsApp Business", "Facebook Page", "LinkedIn Profile", "TikTok", "YouTube", "X (Twitter)", "Threads", "Website / Funnel", "Email", "Phone"];
  const PIPELINE = STAGES.filter(s => s.id !== "opted_out");
  const NOTE_KINDS = ["Note", "Call", "Message", "Meeting"];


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
  let dragContactId = "";
  let lastImportStatus = "";
  let listLimit = 200;
  let detailOpen = false;
  let timelineAll = false;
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
    const cleaned = String(raw).trim().replace(/^(?:[^\d\s.,-]{1,3}|Rs\.?|[A-Z]{3})\s*/, "").replace(/,/g, "");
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

  function formatUsd(val, forceCents = false) {
    if (val === null || val === undefined || val === "") return "—";
    const n = Number(val);
    if (!Number.isFinite(n)) return "—";
    return moneyText(n, forceCents || !Number.isInteger(n));
  }

  function hasFractionalDeals(list) {
    return list.some(c => c.dealValue !== null && Number.isFinite(c.dealValue) && !Number.isInteger(c.dealValue));
  }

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
      dealValue: dealParsed === undefined ? null : dealParsed,
      utmSource: String(raw.utmSource || "").trim(),
      utmCampaign: String(raw.utmCampaign || "").trim(),
      funnelName: String(raw.funnelName || "").trim(),
      funnelId: String(raw.funnelId || "").trim(),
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
    if (c.funnelId) return c.funnelId === funnel.id;
    const key = norm(funnel.name);
    if (!key) return false;
    if (c.funnelName) return norm(c.funnelName) === key;
    if (c.channel !== "Website / Funnel") return false;
    return norm(String(c.source || "").split("›")[0]) === key;
  }

  function hasFunnel(c) {
    return Boolean(c && (c.funnelId || c.funnelName || c.channel === "Website / Funnel"));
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
      if (!belongsToFunnel(c, old)) continue;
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
    const event = p.note ? { at: now, source: p.source || "Workspace", text: String(p.note) } : null;
    const rawDeal = p.dealValue ?? p.deal_value ?? p.value ?? p.amount;
    const parsedDeal = parseDealValue(rawDeal);
    const dealValue = parsedDeal === undefined ? null : parsedDeal;
    const attr = extractAttribution(p);

    if (existing) {
      if (p.name && !existing.name) existing.name = String(p.name).trim();
      if (p.email && !existing.email) existing.email = String(p.email).trim();
      if (p.phone && !existing.phone) existing.phone = String(p.phone).trim();
      if (p.handle && !existing.handle) existing.handle = String(p.handle).trim();
      if (p.channel && !existing.channel) existing.channel = String(p.channel).trim();
      if (dealValue !== null && existing.dealValue === null) existing.dealValue = dealValue;
      if (attr.utmSource && !existing.utmSource) existing.utmSource = attr.utmSource;
      if (attr.utmCampaign && !existing.utmCampaign) existing.utmCampaign = attr.utmCampaign;
      if (attr.funnelName && !existing.funnelName) {
        existing.funnelName = attr.funnelName;
        if (p.funnelId) existing.funnelId = String(p.funnelId);
      }
      if (p.owner && !existing.owner) existing.owner = String(p.owner).trim();
      for (const k of ["person", "website", "profileUrl"]) if (p[k] && !existing[k]) existing[k] = String(p[k]).trim();
      giveFollowUp(existing, p);
      addSource(existing, p.source);
      list(p.sources).forEach(x => addSource(existing, x));
      if (p.optedOut || normalizeStage(p.stage, false) === "opted_out") {
        existing.optedOut = true;
        existing.stage = "opted_out";
      }
      if (Array.isArray(p.tags)) {
        const merged = new Set([...(existing.tags || []), ...p.tags.map(t => String(t || "").trim()).filter(Boolean)]);
        existing.tags = [...merged];
      }
      if (event) {
        const dupTimeline = opts.dedupeTimeline && (existing.timeline || []).some(
          t => t && t.source === event.source && t.text === event.text
        );
        if (!dupTimeline) existing.timeline = [event, ...(existing.timeline || [])].slice(0, 100);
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
    const optedOut = Boolean(p.optedOut || normalizeStage(p.stage, false) === "opted_out" || (p.handle && typeof outStopped === "function" && outStopped(p.handle)));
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
      dealValue,
      utmSource: attr.utmSource,
      utmCampaign: attr.utmCampaign,
      funnelName: attr.funnelName,
      funnelId: attr.funnelName && p.funnelId ? String(p.funnelId) : "",
      tags: Array.isArray(p.tags) ? p.tags.map(t => String(t || "").trim()).filter(Boolean) : [],
      owner: String(p.owner || "").trim(),
      createdAt: now,
      updatedAt: now,
      timeline: event ? [event] : [{ at: now, source: p.source || "Manual", text: "Added to Contacts" }],
      person: String(p.person || "").trim(),
      website: String(p.website || "").trim(),
      profileUrl: String(p.profileUrl || "").trim(),
      followUpAt: followTime(p.followUpAt),
      followUpNote: String(p.followUpNote || "").trim(),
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
  function saveFromOutreach(o, { quiet = false } = {}) {
    let before;
    try { load(true, raw => { before = raw; }); } catch { notify("Your contact list could not be read. Reload the page and try again"); return null; }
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
    const ref = "outreach:" + o.id + ":", d = o.statusDates || {}, m = o.messages || {}, rows = [];
    const put = (key, day, text) => { if (day && text) rows.push({ at: day + "T07:00:00.000Z", day: true, source: "Brand outreach", text, ref: ref + key }); };
    if (o.website_issue) put("issue", o.date, "Website issue: " + o.website_issue);
    for (const [key, label] of [["sent", "First DM"], ["followup", "Follow-up 1"], ["followup2", "Follow-up 2"]]) put(key, d[key], label + " sent" + (m[key] ? ": " + m[key] : ""));
    put("reply", d.replied, o.reply ? "Replied: " + o.reply : "Replied");
    put("closed", d.closed, "Outreach closed");
    if (o.note) put("note", o.statusDate || o.date, "Outreach note: " + o.note);
    if (o.next_action) put("next", d.replied || o.statusDate || o.date, "Next action: " + o.next_action);
    c.timeline = [...list(c.timeline).filter(t => !String(t?.ref || "").startsWith(ref) && !(!was && t?.text === "Added to Contacts")), ...rows]
      .sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 100);
    c.updatedAt = new Date().toISOString();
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
    if (typeof setOutreachStop !== "function") return;
    const byName = on
      ? (Array.isArray(outreach) ? outreach : []).filter(o => o && sameBrandName(c, o.brand))
      : outStopRows().filter(x => x.contact === c.id);
    const brands = new Set([...(c.handle && contactChannelKey(c.channel) === "instagram" ? [c.handle] : []), ...outreachRowsFor(c).map(o => o.brand), ...byName.map(o => o.brand)]);
    for (const brand of brands) if (outStopped(brand) !== on) setOutreachStop(brand, on, c.id);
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
    render();
    return hit.length;
  }

  // ---- Follow-ups ----
  const followUpDue = c => Boolean(followDay(c)) && !c.optedOut && followDay(c) <= today();
  const followText = c => isDay(c.followUpAt) ? dayText(c.followUpAt) : fmtDate(c.followUpAt);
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
  const mergeText = (k, v) => k === "stage" ? stageInfo(v).label : k === "dealValue" ? (v === null ? "" : formatUsd(v)) : k === "followUpAt" ? (isDay(v) ? dayText(v) : fmtDate(v)) : String(v ?? "");

  // Puts two entries of one person together. Nothing is dropped: the email, phone and handle that were not picked are kept as old details.
  function mergeContacts(keepId, dropId, picks = {}) {
    let before;
    try { load(true, raw => { before = raw; }); } catch { return null; }
    const a = get(keepId), b = get(dropId);
    if (!a || !b || a === b) return null;
    for (const c of [a, b]) if (c.followUpDone) { c.followUpAt = ""; c.followUpNote = ""; c.followUpDone = false; }
    const old = { emails: [], phones: [], handles: [], names: [] };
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
    if (!a.funnelId || norm(a.funnelName) === norm(b.funnelName)) a.funnelId = a.funnelId || (norm(a.funnelName) === norm(b.funnelName) ? b.funnelId : "") || "";
    if (a.optedOut || b.optedOut) { a.optedOut = true; a.stage = "opted_out"; } else a.optedOut = a.stage === "opted_out";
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
    drafts.delete(a.id);
    drafts.delete(b.id);
    selectedId = a.id;
    const back = undoTo(before);
    render();
    return { contact: a, undo() { if (back() && moved.length) relinkOutreachContact(a.id, b.id, moved); } };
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
    } catch {}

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
            note: "Outreach (" + (o.status || "sent") + ")" + (issueText ? ": " + issueText : "")
          }, { silent: true, skipLoad: true, dedupeTimeline: true });
          if (contacts.length > before) imported++;
        }
      }
    } catch {}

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
            handle: String(m.sender).startsWith("@") ? m.sender : "",
            channel: m.platform || "Instagram",
            source: isComment ? "Comments" : "Messages",
            stage: "lead",
            utmSource: m.utmSource || m.utm_source || norm(m.platform || "instagram"),
            utmCampaign: m.utmCampaign || m.utm_campaign || "",
            funnelName: m.funnelName || m.funnel_name || "",
            tags: ["inbox", isComment ? "comment" : "dm"],
            note: (isComment ? "Comment: " : "DM: ") + String(m.message || "").slice(0, 180)
          }, { silent: true, skipLoad: true, dedupeTimeline: true });
          if (contacts.length > before) imported++;
        }
      }
    } catch {}

      // WhatsApp's browser-local store is never a CRM source.
      if (!scanned) {
        render();
        notify("Nothing in Outreach, Messages or Comments to sync yet");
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

  function stageInfo(id) {
    return STAGES.find(s => s.id === id) || STAGES[0];
  }

  function fmtDate(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? "" : d.toLocaleString("en", { dateStyle: "medium", timeStyle: "short" });
  }

  function moveStage(id, nextStage, originLabel = "Pipeline") {
    const c = contacts.find(x => x.id === id);
    if (!c) return false;
    const target = normalizeStage(nextStage, nextStage === "opted_out");
    if (c.stage === target) return false;
    const wasOptedOut = Boolean(c.optedOut || c.stage === "opted_out"), out = target === "opted_out";
    const told = new Set(wasOptedOut !== out ? [out] : []);
    selectedId = c.id;
    const done = change(id, x => {
      if (out) x.stageBefore = x.stage;
      x.stage = target;
      x.optedOut = out;
      if (out) addEvent(x, "Compliance", "Marked as opted out (do-not-contact)");
      else if (wasOptedOut) addEvent(x, "Compliance", "Removed opt-out and moved to " + stageInfo(target).label);
      else addEvent(x, originLabel, "Moved to " + stageInfo(target).label);
    }, x => out ? x.name + " is opted out. Message buttons and reminders are off" : "Moved " + x.name + " to " + stageInfo(target).label,
    { undo: () => { if (told.size) tellOutreach(get(id) || c, !out); } });
    if (!done) return false;
    if (told.size) tellOutreach(done.contact, out);
    return true;
  }

  // Leaving Opted out always asks, whichever control was used.
  async function askMove(id, stage, origin) {
    const c = get(id);
    if (!c || c.stage === stage) return false;
    if (c.optedOut && stage !== "opted_out" && typeof askConfirm === "function"
      && !(await askConfirm(c.name + " asked not to be contacted. Did they agree to hear from you again?", { okLabel: "Yes, allow contact" }))) {
      render();
      return false;
    }
    return moveStage(id, stage, origin);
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

  function funnelFilterTest() {
    const value = $("crm-funnel-filter")?.value || "";
    if (!value) return null;
    if (value === "none") return c => !hasFunnel(c);
    const project = savedFunnels().find(p => "id:" + p.id === value);
    return project ? c => belongsToFunnel(c, project) : null;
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
  }

  // Opens Contacts showing one funnel, and one stage when the funnel map sends one.
  function showFunnel(funnelId, stage = "") {
    if (typeof openSection === "function") openSection("contacts");
    if ($("crm-search")) $("crm-search").value = "";
    if ($("crm-stage-filter")) $("crm-stage-filter").value = STAGES.some(s => s.id === stage) ? stage : "";
    refreshFunnelFilter(funnelId ? "id:" + funnelId : "none");
    render();
    $("crm-funnel-filter")?.focus({ preventScroll: true });
  }

  // Follow-ups, sources and tags share one filter, because only one of them is ever needed at a time.
  function moreFilterTest() {
    const value = $("crm-more-filter")?.value || "";
    if (!value) return null;
    if (value === "due") return followUpDue;
    if (value === "planned") return c => Boolean(followDay(c)) && !c.optedOut;
    if (value === "none") return c => !followDay(c) && !c.optedOut && c.stage !== "customer";
    if (value === "bare") return c => !c.email && !c.phone && !c.handle;
    if (value === "twins") { const twins = duplicateIndex(); return c => twins.has(c.id); }
    if (value.startsWith("from:")) return c => list(c.sources).includes(value.slice(5));
    if (value.startsWith("tag:")) return c => list(c.tags).some(t => t.toLowerCase() === value.slice(4));
    return null;
  }

  function refreshMoreFilter(twins) {
    const select = $("crm-more-filter");
    if (!select) return;
    const value = select.value, n = fn => contacts.filter(fn).length, sources = new Map(), tags = new Map();
    for (const c of contacts) {
      for (const s of list(c.sources)) sources.set(s, (sources.get(s) || 0) + 1);
      for (const t of new Set(list(c.tags).map(x => x.toLowerCase()))) tags.set(t, (tags.get(t) || 0) + 1);
    }
    const opt = (v, text) => `<option value="${escH(v)}">${escH(text)}</option>`;
    const top = map => [...map].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 40);
    select.innerHTML = opt("", "Everyone")
      + `<optgroup label="Follow-ups">${opt("due", "Follow-up due (" + n(followUpDue) + ")")}${opt("planned", "Follow-up planned (" + n(c => followDay(c) && !c.optedOut) + ")")}${opt("none", "No follow-up planned")}</optgroup>`
      + `<optgroup label="Clean up">${opt("twins", "Possible duplicates (" + twins.size + ")")}${opt("bare", "No email, phone or handle")}</optgroup>`
      + (sources.size ? `<optgroup label="Came from">${top(sources).map(([s, k]) => opt("from:" + s, s + " (" + k + ")")).join("")}</optgroup>` : "")
      + (tags.size ? `<optgroup label="Tags">${top(tags).map(([t, k]) => opt("tag:" + t, t + " (" + k + ")")).join("")}</optgroup>` : "");
    select.value = [...select.options].some(o => o.value === value) ? value : "";
  }

  const SORTS = {
    updated: (a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)),
    name: (a, b) => a.name.replace(/^@/, "").localeCompare(b.name.replace(/^@/, "")),
    deal: (a, b) => (b.dealValue ?? -1) - (a.dealValue ?? -1),
    follow: (a, b) => (followDay(a) || "9999").localeCompare(followDay(b) || "9999")
  };

  function matchingContacts() {
    const q = ($("crm-search")?.value || "").trim().toLowerCase();
    const digits = /^[+()0-9.\s-]+$/.test(q) ? phoneDigits(q).replace(/^0/, "") : "";
    const st = $("crm-stage-filter")?.value || "";
    const inFunnel = funnelFilterTest(), more = moreFilterTest(), sort = SORTS[$("crm-sort")?.value];
    const rows = contacts.filter(c => {
      if (st && c.stage !== st) return false;
      if (inFunnel && !inFunnel(c)) return false;
      if (more && !more(c)) return false;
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
        ...list(c.timeline).filter(t => NOTE_KINDS.includes(t?.source)).map(t => t.text)
      ].join(" ").toLowerCase().includes(q);
    });
    return sort ? rows.sort(sort) : rows;
  }

  let renderedContactSource;
  function exportMatchingContacts() {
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
    return downloadContactsCsv(matchingContacts());
  }

  function exportCsv() {
    return downloadContactsCsv(load());
  }

  function downloadContactsCsv(rows) {
    if (!rows.length) {
      notify("No contacts to export yet");
      return "";
    }
    const lines = [CSV_HEADERS.map(csvEscape).join(",")];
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
        c.funnelName,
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
        list(c.timeline).filter(t => NOTE_KINDS.includes(t?.source)).map(t => String(t.at || "").slice(0, 10) + " " + t.source + ": " + t.text).join("\n")
      ];
      lines.push(row.map(csvEscape).join(","));
    }
    const csv = lines.join("\r\n") + "\r\n";
    if (typeof Blob === "function" && typeof URL === "function" && typeof URL.createObjectURL === "function") {
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "omnisocial-contacts-" + new Date().toISOString().slice(0, 10) + ".csv";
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
  const csvColumns = head => head.map(h => CSV_HEADER_MAP[String(h || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "")] || "");
  // Exported cells that start with a sign carry a quote mark in front, so a spreadsheet never runs them. Take it off again.
  const csvCell = v => String(v ?? "").trim().replace(/^'(?=\s*[=+\-@|])/, "");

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
      splitContactColumn(rec);
      // A row that names a saved project goes there. Otherwise it belongs to the funnel the file was opened from.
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
        tags,
        owner: rec.owner || "",
        person: rec.person || "",
        website: rec.website || "",
        profileUrl: rec.profileUrl || "",
        followUpAt: followTime(rec.followUpAt),
        followUpNote: rec.followUpNote || "",
        note: rec.note || (fromForm ? "Lead form entry imported" : "Imported from CSV")
      };
    });
  }

  // Puts the people into the list in memory and says what happened to each one. Saving is the caller's job.
  function addCsvPeople(people) {
    const results = [], out = { added: 0, merged: 0, skipped: 0, capped: 0, stopped: 0, results };
    for (const p of people) {
      if (!p) { out.skipped++; results.push({ kind: "skip" }); continue; }
      const { fromForm, ...payload } = p;
      const existing = findExisting(payload);
      if (!existing && contacts.length >= MAX_CONTACTS) { out.capped++; out.skipped++; results.push({ kind: "full" }); continue; }
      // The same file is often opened again next month. Do not repeat its history.
      const saved = upsert(payload, { silent: true, skipLoad: true, dedupeTimeline: true });
      out[existing ? "merged" : "added"]++;
      if (saved?.optedOut) out.stopped++;
      results.push({ kind: existing ? "merge" : "new", name: saved?.name || "", stopped: Boolean(saved?.optedOut) });
    }
    return out;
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
    const { added, merged, skipped, capped } = addCsvPeople(csvPeople(rows.slice(1), colMap, defaults));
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
      const back = undoTo(baseline);
      undo = () => { if (back()) setImportStatus("Import undone"); };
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
    const head = rows[0], body = rows.slice(1), colMap = csvColumns(head);
    const sample = c => csvCell(body.find(r => csvCell(r[c]))?.[c]).slice(0, 80);
    openSidePanel("Import contacts", `
      <p class="sub">${escH(fileName)} has ${escH(count(body.length, "row", "rows"))}. Nothing is saved until you press Import.</p>
      <div id="crm-preview-result" role="status"></div>
      <div class="out-links"><button type="button" class="btn" id="crm-preview-go">Import</button><button type="button" class="ghost" data-side-close>Cancel</button></div>
      <div class="out-box"><h3>Columns</h3>
        <p class="sub">Check what each column of your file becomes.</p>
        <ul class="crm-columns">${head.map((h, i) => `<li><label for="crm-col-${i}"><b>${escH(String(h || "").trim() || "Column " + (i + 1))}</b><span>${escH(sample(i) || "Empty")}</span></label>
          <select id="crm-col-${i}" data-crm-column="${i}">${IMPORT_FIELDS.map(([v, l]) => `<option value="${v}"${colMap[i] === v ? " selected" : ""}>${escH(l)}</option>`).join("")}</select></li>`).join("")}</ul></div>
      <div class="out-box"><h3>First rows</h3><ul class="crm-preview" id="crm-preview-rows"></ul></div>`, { key: "crm-import" });

    const paint = () => {
      const named = colMap.some(k => IDENTITY_FIELDS.includes(k)), go = $("crm-preview-go"), box = $("crm-preview-result");
      let people = [], res = null;
      if (named) {
        // A trial run on a copy in memory. The saved list is read again right after.
        load();
        people = csvPeople(body, colMap);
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
    $("crm-preview-go").addEventListener("click", async () => {
      await closeSidePanel(true);
      importCsvText(csvText, beforeRead, {}, colMap);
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

  function renderAttributionBadges(c) {
    const items = [];
    if (c.utmSource) items.push(`<span title="UTM source">${escH(c.utmSource)}</span>`);
    if (c.utmCampaign) items.push(`<span title="UTM campaign">${escH(c.utmCampaign)}</span>`);
    if (c.funnelName) items.push(`<span title="Funnel">${escH(c.funnelName)}</span>`);
    if (!items.length) {
      items.push(`<span title="Source">${escH(c.source || c.channel)}</span>`);
    }
    return items.join("");
  }

  function setView(view) {
    activeView = view === "pipeline" ? "pipeline" : "list";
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
      const inFunnel = funnelFilterTest();
      if (inFunnel && !inFunnel(match)) $("crm-funnel-filter").value = "";
      const more = moreFilterTest();
      if (more && !more(match)) $("crm-more-filter").value = "";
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

  function clearFilters() {
    for (const id of ["crm-search", "crm-stage-filter", "crm-funnel-filter", "crm-more-filter"]) if ($(id)) $(id).value = "";
    render();
    $("crm-search")?.focus();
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

  function actionBar(c) {
    const profile = profileOf(c), site = webUrl(c.website), link = (href, text, kind, main) =>
      `<a class="${main ? "btn" : "ghost"} small" href="${escH(href)}"${/^https?:/.test(href) ? ' target="_blank" rel="noopener noreferrer"' : ""}${kind ? ` data-crm-kind="${kind}"` : ""}>${escH(text)}</a>`;
    const look = [profile && link(profile, "Open profile"), site && link(site, "Website")].filter(Boolean).join("");
    if (c.optedOut) {
      return `<div class="crm-note-box" id="crm-stopped"><p><b>Do not contact.</b> This person asked not to hear from you. Message, email and call buttons and reminders are off.</p>
        <div class="crm-actions">${look}<button type="button" class="ghost small" id="crm-allow">Allow contact again</button></div></div>`;
    }
    const chat = conversationsOf(c)[0], thread = whatsappThreadOf(c), dm = directMessageOf(c), wa = whatsappUrl(c.phone), ways = [];
    if (chat) ways.push(main => `<button type="button" class="${main ? "btn" : "ghost"} small" data-crm-chat="${escH(chat.id)}">${chat.kind === "comment" ? "Open comment" : "Open conversation"}</button>`);
    if (thread) ways.push(main => `<button type="button" class="${main ? "btn" : "ghost"} small" data-crm-thread="${escH(thread.id)}">Open WhatsApp chat</button>`);
    else if (wa) ways.push(main => `<button type="button" class="${main ? "btn" : "ghost"} small" data-crm-newchat="${escH(c.id)}">Start WhatsApp chat</button>`);
    if (dm) ways.push(main => link(dm[1], dm[0], "Message", main));
    if (wa) ways.push(main => link(wa, "WhatsApp app", "Message", main));
    if (c.email && emailOk(c.email)) ways.push(main => link("mailto:" + encodeURIComponent(c.email).replace(/%40/g, "@"), "Email", "Message", main));
    if (c.phone && phoneOk(c.phone)) ways.push(main => link("tel:" + c.phone.replace(/[^\d+]/g, ""), "Call", "Call", main));
    return `<div class="crm-actions" role="group" aria-label="Contact ${escH(c.name)}">${ways.map((w, i) => w(i === 0)).join("")}${look}</div>
      ${ways.length ? "" : '<p class="hintline">Add an email, a phone number or a social handle below, then you can write or call from here.</p>'}
      ${c.phone && !wa ? '<p class="hintline">To open WhatsApp, save the phone number with its country code, for example +92 300 5550192.</p>' : ""}`;
  }

  // Every place this person came from, with a way back to it where there is one.
  function originRows(c) {
    const rows = [], used = new Set(), sources = list(c.sources);
    const covers = re => sources.forEach(s => { if (re.test(s)) used.add(s); });
    for (const x of conversationsOf(c).slice(0, 3)) {
      const comment = x.kind === "comment";
      covers(comment ? /^comments?$/i : /^(messages?|inbox|manual inbox)$/i);
      rows.push([comment ? "Comments" : "Messages", String(x.message || "").slice(0, 90), `<button type="button" class="plain" data-crm-chat="${escH(x.id)}">Open</button>`]);
    }
    const thread = whatsappThreadOf(c);
    if (thread) { covers(/^whatsapp/i); rows.push(["WhatsApp", thread.name || thread.phone, `<button type="button" class="plain" data-crm-thread="${escH(thread.id)}">Open</button>`]); }
    for (const o of outreachRowsFor(c).slice(0, 3)) {
      covers(/outreach/i);
      rows.push(["Brand outreach", o.brand + (typeof OUT_LABEL !== "undefined" && OUT_LABEL[o.status] ? ", " + OUT_LABEL[o.status].toLowerCase() : ""), `<button type="button" class="plain" data-crm-brand="${escH(o.id)}" data-brand="${escH(o.brand)}">Open</button>`]);
    }
    const funnel = savedFunnels().find(p => belongsToFunnel(c, p));
    if (funnel) {
      sources.forEach(s => { if (norm(s.split("›")[0]) === norm(funnel.name)) used.add(s); });
      rows.push([funnel.kind === "site" ? "Site" : "Funnel", funnel.name, `<button type="button" class="plain" id="crm-open-funnel" data-funnel="${escH(funnel.id)}">Open funnel</button>`]);
    }
    const ads = window.OmniCampaigns, campaign = c.utmCampaign && ads?.byTag?.(c.utmCampaign);
    if (campaign) rows.push(["Ad campaign", ads.nameOf(campaign), `<button type="button" class="plain" data-crm-campaign="${escH(campaign)}">Open campaign</button>`]);
    for (const s of sources) if (!used.has(s)) rows.push([s, "", ""]);
    return rows;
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
    const rank = c => PIPELINE.findIndex(s => s.id === c.stage);
    const first = k => k === "stage" && rank(b) > rank(a) ? "b" : "a";
    const stopped = a.optedOut || b.optedOut;
    const differ = MERGE_FIELDS.filter(([k]) => !(/^followUp/.test(k) && (a.followUpDone || b.followUpDone)) && filled(a[k]) && filled(b[k]) && mergeText(k, a[k]).trim() !== mergeText(k, b[k]).trim() && !(k === "stage" && stopped));
    openSidePanel("Merge two contacts", `
      <p class="sub">${escH(a.name)} and ${escH(b.name)} become one contact. Tags, notes, history and sources of both are kept. An email, phone or handle you do not pick is still recognised as this person.</p>
      ${stopped ? '<p class="out-warn">One of them is opted out, so the merged contact stays opted out.</p>' : ""}
      ${differ.map(([k, label]) => `<fieldset class="crm-merge-field"><legend>${label}</legend>${[["a", a], ["b", b]].map(([side, c]) =>
        `<label class="out-pick"><input type="radio" name="crm-merge-${k}" value="${side}"${side === first(k) ? " checked" : ""}><span>${escH(mergeText(k, c[k]))}</span></label>`).join("")}</fieldset>`).join("")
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
      utmSource: val("utm-source"), utmCampaign: val("utm-campaign"), funnelName: val("funnel"), tags: [...new Set(val("tags").split(",").map(t => t.trim()).filter(Boolean))]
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
            <p class="sub">Everyone who messaged, commented or filled in a form, with their funnel and stage. Saved in this browser only.</p>
          </div>
          <button type="button" class="btn" id="crm-add-toggle" aria-controls="crm-add-form" aria-expanded="false">Add contact</button>
        </div>
        <form class="workspace-form-band" id="crm-add-form" novalidate hidden>
          <h2>Add contact</h2>
          <div class="mod-form-grid">
            <div><label class="flabel" for="crm-name">Name</label><input id="crm-name" placeholder="Amina Khan" required></div>
            <div><label class="flabel" for="crm-email">Email</label><input id="crm-email" type="email" placeholder="name@brand.com"></div>
            <div><label class="flabel" for="crm-phone">Phone / WhatsApp</label><input id="crm-phone" type="tel" placeholder="+92 300 5550192"></div>
            <div><label class="flabel" for="crm-handle">Social handle</label><input id="crm-handle" placeholder="@aminakhan"></div>
            <div><label class="flabel" for="crm-channel">Primary channel</label>
              <select id="crm-channel">${channelOptions("")}</select>
            </div>
            <div><label class="flabel" for="crm-stage">Pipeline stage</label>
              <select id="crm-stage">${stageOptions("lead")}</select>
            </div>
            <div><label class="flabel" for="crm-deal-value">Deal value (<span data-currency>${currencyCode()}</span>)</label><input id="crm-deal-value" type="number" min="0" step="0.01" inputmode="decimal" placeholder="1200"></div>
            <div><label class="flabel" for="crm-next">Next follow-up</label><input id="crm-next" type="date"></div>
            <div><label class="flabel" for="crm-tags">Tags</label><input id="crm-tags" placeholder="agency, hot-lead"></div>
          </div>
          <div><label class="flabel" for="crm-note">Note</label><textarea id="crm-note" rows="2" maxlength="2000" placeholder="What they asked for"></textarea></div>
          <details class="out-more"><summary>More details</summary>
            <div class="mod-form-grid">
              <div><label class="flabel" for="crm-person">Person or company</label><input id="crm-person" placeholder="Bright Cafe"></div>
              <div><label class="flabel" for="crm-website">Website</label><input id="crm-website" inputmode="url" placeholder="brand.com"></div>
              <div><label class="flabel" for="crm-profile">Profile link</label><input id="crm-profile" inputmode="url" placeholder="instagram.com/brand"></div>
              <div><label class="flabel" for="crm-owner">Owner</label><input id="crm-owner" placeholder="Who looks after them"></div>
              <div><label class="flabel" for="crm-utm-source">UTM source</label><input id="crm-utm-source" placeholder="instagram"></div>
              <div><label class="flabel" for="crm-utm-campaign">UTM campaign</label><input id="crm-utm-campaign" list="crm-campaign-list" placeholder="q1-launch"></div>
              <div><label class="flabel" for="crm-funnel">Funnel / site</label><input id="crm-funnel" list="crm-funnel-list" placeholder="Lead Magnet Funnel"></div>
            </div>
          </details>
          <datalist id="crm-campaign-list"></datalist>
          <datalist id="crm-funnel-list"></datalist>
          <div class="row mt3">
            <button type="submit" class="btn" aria-describedby="crm-add-error">Save contact</button>
            <button type="button" class="ghost" id="crm-add-cancel">Close</button>
          </div>
          <p class="hintline mt2" id="crm-add-error" role="alert" hidden></p>
        </form>
        <details class="crm-data-tools" id="crm-data-tools">
          <summary class="ghost">Import, export &amp; sync</summary>
          <div class="row">
            <button type="button" class="ghost" id="crm-sync-btn">Sync Outreach, Messages &amp; Comments</button>
            <button type="button" class="ghost" id="crm-import-btn" aria-describedby="crm-import-status">Import CSV</button>
            <input type="file" id="crm-import-file" accept=".csv,text/csv" class="sr-file" aria-label="Import contacts CSV">
            <button type="button" class="ghost" id="crm-export-btn" aria-describedby="crm-export-scope">Export all contacts</button>
            <span class="desc" id="crm-export-scope"></span>
          </div>
        </details>
        <p class="hintline mb4" id="crm-import-status" role="status" hidden></p>
        <div class="crm-note-box" id="crm-due" hidden></div>
        <div class="crm-note-box" id="crm-twins" hidden></div>
        <div class="crm-view-toggle mb4" id="crm-view-toggle" role="group" aria-label="Contacts view">
          <button type="button" id="crm-view-list" data-crm-view="list" aria-pressed="true" class="is-active">List</button>
          <button type="button" id="crm-view-pipeline" data-crm-view="pipeline" aria-pressed="false">Pipeline</button>
        </div>
        <div class="toolbar" id="crm-toolbar">
          <input id="crm-search" type="search" placeholder="Search contacts" aria-label="Search contacts">
          <select id="crm-stage-filter" aria-label="Filter contacts by stage">
            <option value="">All stages</option>
            ${stageOptions("")}
          </select>
          <select id="crm-more-filter" aria-label="Filter contacts by follow-up, source or tag"></select>
          <select id="crm-funnel-filter" aria-label="Filter contacts by funnel" hidden></select>
          <select id="crm-sort" aria-label="Sort contacts">
            <option value="">Newest first</option>
            <option value="updated">Last changed</option>
            <option value="follow">Next follow-up</option>
            <option value="deal">Deal value</option>
            <option value="name">Name</option>
          </select>
          <span class="resultcount" id="crm-count" role="status"></span>
        </div>
        <div id="crm-pipeline-wrap" class="mb4" hidden>
          <div class="mod-kpi-strip" id="crm-kpis"></div>
          <div id="crm-pipeline-empty" hidden></div>
          <p class="hintline" id="crm-board-help">Drag a card to another stage. With the keyboard, go to its move handle and press the left or right arrow.</p>
          <div class="crm-kanban" id="crm-kanban" role="region" aria-label="Contact pipeline"></div>
        </div>
        <div class="mod-split" id="crm-workspace">
          <div class="mod-card" id="crm-list-card">
            <div class="mod-card-head"><h2>Directory</h2></div>
            <div class="list" id="crm-list"></div>
          </div>
          <div class="mod-card" id="crm-detail"></div>
        </div>
      </div>
    `;

    $("crm-sync-btn").addEventListener("click", syncFromWorkspace);
    $("crm-export-btn").addEventListener("click", exportMatchingContacts);
    $("crm-import-btn").addEventListener("click", () => $("crm-import-file")?.click());
    const tools = $("crm-data-tools");
    document.addEventListener("click", e => { if (tools.open && (!tools.contains(e.target) || e.target.closest("button"))) tools.open = false; });
    tools.addEventListener("keydown", e => { if (e.key === "Escape" && tools.open) { tools.open = false; tools.querySelector("summary").focus(); } });
    $("crm-import-file").addEventListener("change", e => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      if (file.size > MAX_CSV_BYTES) {
        const msg = "This CSV is over the 5 MB limit. Split it into smaller files and import each one.";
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
      reader.addEventListener("load", () => previewImport(String(reader.result || ""), beforeRead, file.name));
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
    for (const id of ["crm-stage-filter", "crm-funnel-filter", "crm-more-filter", "crm-sort"]) $(id).addEventListener("change", refilter);
    // Coming back to Contacts later starts at the list, not at the last person.
    new MutationObserver(() => { if (!sec.classList.contains("active") && detailOpen) { detailOpen = false; syncDetail(); } }).observe(sec, { attributes: true, attributeFilter: ["class"] });

    const toggleAddForm = (open, focus = true) => {
      $("crm-add-form").hidden = !open;
      $("crm-add-toggle").setAttribute("aria-expanded", String(open));
      if (focus) $(open ? "crm-name" : "crm-add-toggle").focus();
    };
    $("crm-add-toggle").addEventListener("click", () => toggleAddForm($("crm-add-form").hidden));
    $("crm-add-cancel").addEventListener("click", () => toggleAddForm(false));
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
      $("crm-search").value = "";
      $("crm-stage-filter").value = "";
      $("crm-funnel-filter").value = "";
      $("crm-more-filter").value = "due";
      $("crm-sort").value = "follow";
      setView("list");
      refilter();
      $("crm-list").querySelector("[data-crm-select]")?.focus();
    });

    $("crm-twins").addEventListener("click", e => {
      if (!e.target.closest("#crm-show-twins")) return;
      for (const id of ["crm-search", "crm-stage-filter", "crm-funnel-filter"]) $(id).value = "";
      $("crm-more-filter").value = "twins";
      $("crm-sort").value = "name";
      setView("list");
      refilter();
      $("crm-list").querySelector("[data-crm-select]")?.focus();
    });

    $("crm-list").addEventListener("click", e => {
      if (e.target.closest("#crm-clear-filters")) return clearFilters();
      if (e.target.closest("#crm-empty-add")) return toggleAddForm(true);
      if (e.target.closest("#crm-empty-import")) return $("crm-import-file").click();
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
    $("crm-list").addEventListener("change", e => {
      const sel = e.target.closest("[data-crm-move]");
      if (sel) void askMove(sel.dataset.crmMove, sel.value, "Directory");
    });

    $("crm-pipeline-empty").addEventListener("click", e => {
      if (e.target.closest("#crm-clear-filters-board")) clearFilters();
    });

    const kanban = $("crm-kanban");
    kanban.addEventListener("click", e => {
      const stepBtn = e.target.closest("[data-crm-step]");
      if (stepBtn) {
        const [id, delta] = stepBtn.dataset.crmStep.split(":");
        const next = stepStage(get(id), Number(delta));
        if (next) moveStage(id, next.id, "Pipeline board");
        return;
      }
      const selBtn = e.target.closest("[data-crm-select]");
      if (selBtn) {
        openContact(selBtn.dataset.crmSelect, { revealFromOutside: false });
        return;
      }
      if (e.target.closest("select, button, input, textarea")) return;
      const card = e.target.closest("[data-crm-card]");
      if (card) {
        openContact(card.dataset.crmCard, { revealFromOutside: false });
      }
    });

    kanban.addEventListener("change", e => {
      const sel = e.target.closest("[data-crm-move]");
      if (sel) void askMove(sel.dataset.crmMove, sel.value, "Pipeline board");
    });

    kanban.addEventListener("dragstart", e => {
      if (e.target.closest("select, button, input, textarea")) {
        e.preventDefault();
        return;
      }
      const card = e.target.closest("[data-crm-card]");
      if (!card) return;
      dragContactId = card.dataset.crmCard || "";
      card.classList.add("is-dragging");
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", dragContactId);
      }
    });

    const markColumn = col => kanban.querySelectorAll("[data-crm-col]").forEach(el => el.classList.toggle("is-dragover", el === col));
    kanban.addEventListener("dragover", e => {
      const col = e.target.closest("[data-crm-col]");
      if (!col) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
      markColumn(col);
    });

    kanban.addEventListener("dragleave", e => {
      const col = e.target.closest("[data-crm-col]");
      if (col && !col.contains(e.relatedTarget)) col.classList.remove("is-dragover");
    });

    kanban.addEventListener("drop", e => {
      const col = e.target.closest("[data-crm-col]");
      markColumn(null);
      if (!col) return;
      e.preventDefault();
      const id = dragContactId || e.dataTransfer?.getData("text/plain") || "";
      dragContactId = "";
      if (id && col.dataset.crmCol) void askMove(id, col.dataset.crmCol, "Pipeline board");
    });

    kanban.addEventListener("dragend", () => {
      dragContactId = "";
      markColumn(null);
      kanban.querySelectorAll(".is-dragging").forEach(el => el.classList.remove("is-dragging"));
    });

    // The handle works with a finger, a pen and the arrow keys, where the browser's own drag does not.
    kanban.addEventListener("keydown", e => {
      const grip = e.target.closest("[data-crm-grip]");
      if (!grip || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
      e.preventDefault();
      const c = get(grip.dataset.crmGrip), idx = STAGES.findIndex(s => s.id === c?.stage), next = STAGES[idx + (e.key === "ArrowRight" ? 1 : -1)];
      if (c && next) void askMove(c.id, next.id, "Pipeline board").then(() => kanban.querySelector(`[data-crm-grip="${CSS.escape(c.id)}"]`)?.closest("[data-crm-card]").scrollIntoView({ block: "nearest", inline: "nearest" }));
    });
    kanban.addEventListener("pointerdown", e => {
      const grip = e.target.closest("[data-crm-grip]");
      if (!grip || e.button) return;
      const card = grip.closest("[data-crm-card]"), id = grip.dataset.crmGrip, x0 = e.clientX, y0 = e.clientY, box = card.getBoundingClientRect();
      let ghost = null, col = null, x = x0, y = y0, frame = 0;
      // Otherwise the browser starts its own drag of the card and this one is cut off.
      card.draggable = false;
      grip.setPointerCapture(e.pointerId);
      const place = () => {
        ghost.style.setProperty("transform", `translate(${Math.round(box.left + x - x0)}px,${Math.round(box.top + y - y0)}px)`);
        col = document.elementFromPoint(x, y)?.closest("[data-crm-col]") || null;
        markColumn(col);
      };
      // Near an edge the board scrolls on its own, so the last stages can be reached on a phone.
      const scroll = () => {
        const r = kanban.getBoundingClientRect(), step = x > Math.min(r.right, innerWidth) - 44 ? 6 : x < Math.max(r.left, 0) + 44 ? -6 : 0;
        if (step) { kanban.scrollLeft += step; place(); }
        frame = requestAnimationFrame(scroll);
      };
      const move = ev => {
        x = ev.clientX; y = ev.clientY;
        if (!ghost) {
          if (Math.hypot(x - x0, y - y0) < 6) return;
          ghost = document.createElement("div");
          ghost.className = "crm-ghost";
          ghost.textContent = get(id)?.name || "";
          ghost.setAttribute("aria-hidden", "true");
          ghost.style.setProperty("inline-size", box.width + "px");
          document.body.appendChild(ghost);
          card.classList.add("is-dragging");
          kanban.classList.add("is-moving");
          frame = requestAnimationFrame(scroll);
        }
        place();
      };
      const stop = drop => {
        grip.removeEventListener("pointermove", move);
        grip.removeEventListener("pointerup", up);
        grip.removeEventListener("pointercancel", cancel);
        document.removeEventListener("keydown", esc, true);
        cancelAnimationFrame(frame);
        const target = drop && ghost && col ? col.dataset.crmCol : "";
        ghost?.remove();
        card.draggable = true;
        card.classList.remove("is-dragging");
        kanban.classList.remove("is-moving");
        markColumn(null);
        if (target) void askMove(id, target, "Pipeline board");
      };
      const up = () => stop(true), cancel = () => stop(false);
      const esc = ev => { if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); stop(false); } };
      grip.addEventListener("pointermove", move);
      grip.addEventListener("pointerup", up);
      grip.addEventListener("pointercancel", cancel);
      document.addEventListener("keydown", esc, true);
    });

    const detail = $("crm-detail");
    detail.addEventListener("click", e => {
      if (e.target.closest("#crm-back")) {
        detailOpen = false;
        syncDetail();
        const container = $(activeView === "pipeline" ? "crm-kanban" : "crm-list");
        const target = container.querySelector('[data-crm-select][aria-pressed="true"]') || $("crm-search");
        target.focus({ preventScroll: true });
        target.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
        return;
      }
      const at = sel => e.target.closest(sel);
      if (at("#crm-open-funnel")) return void window.OmniSites?.openProject?.(at("#crm-open-funnel").dataset.funnel);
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
        openSection("whatsapp");
        setTimeout(() => { if (window.OmniWhatsAppInbox?.openThread?.(thread.dataset.crmThread) === false) notify("Choose this chat in the WhatsApp list"); }, 0);
      } else if (brand) {
        if (typeof focusOutreachRecord === "function") focusOutreachRecord(brand.dataset.crmBrand, brand.dataset.brand);
      } else if (at("[data-crm-kind]")) {
        // The link opens by itself. The note box is ready for what was said.
        const kind = $("crm-note-kind");
        if (kind) kind.value = at("[data-crm-kind]").dataset.crmKind;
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
        change(c.id, x => {
          if (done) addEvent(x, "Follow-up", "Followed up" + (x.followUpNote ? ": " + x.followUpNote : ""));
          x.followUpDone = done;
          if (!done) { x.followUpAt = ""; x.followUpNote = ""; }
        }, done ? "Follow-up done" : "Reminder removed");
        ($("crm-follow-date") || $("crm-detail-title"))?.focus();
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
      if (!el.id || !el.matches("input, textarea, select") || el.id === "crm-detail-stage" || !selectedId) return;
      const own = drafts.get(selectedId) || {};
      own[el.id] = el.value;
      drafts.set(selectedId, own);
      paintUnsaved();
    });

    detail.addEventListener("change", e => {
      const c = get(selectedId);
      if (c && e.target.id === "crm-detail-stage") void askMove(c.id, e.target.value, "Pipeline");
    });

    detail.addEventListener("submit", e => {
      e.preventDefault();
      const c = get(selectedId);
      if (!c) return;
      if (e.target.id === "crm-follow-form") return saveFollowUp();
      if (e.target.id === "crm-edit-form") {
        const next = readContactForm("crm-detail-", notify);
        if (!next) return;
        const names = { name: "name", dealValue: "deal value", email: "email", phone: "phone", handle: "handle", channel: "channel", person: "person", website: "website", profileUrl: "profile link", owner: "owner" };
        const changes = Object.keys(names).filter(k => c[k] !== next[k]).map(k => k === "dealValue" ? "deal value " + formatUsd(next[k], next[k] !== null && !Number.isInteger(next[k])) : k === "name" ? "name, was " + c.name : names[k]);
        if (c.utmSource !== next.utmSource || c.utmCampaign !== next.utmCampaign || c.funnelName !== next.funnelName) changes.push("attribution");
        if (list(c.tags).join() !== next.tags.join()) changes.push("tags");
        const mine = drafts.get(c.id);
        dropDraft(c.id, Object.keys(mine || {}).filter(k => k.startsWith("crm-detail-")));
        if (!changes.length) { render(); return notify("Nothing to save. The details are the same"); }
        if (!change(c.id, x => {
          if (norm(x.funnelName) !== norm(next.funnelName)) x.funnelId = savedFunnels().find(p => norm(p.name) === norm(next.funnelName))?.id || "";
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
    if (!isDay(date)) { $("crm-follow-date")?.focus(); return notify("Choose a day for the follow-up"); }
    if (date < today()) { $("crm-follow-date")?.focus(); return notify("Choose today or a later day"); }
    dropDraft(c.id, ["crm-follow-date", "crm-follow-note"]);
    change(c.id, x => { if (followDay(x) !== date) x.followUpAt = date; x.followUpNote = note; x.followUpDone = false; }, "Reminder set for " + dayText(date));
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
      if (add.size && kept.open) { $("crm-add-form").hidden = false; $("crm-add-toggle").setAttribute("aria-expanded", "true"); }
    } catch { /* Nothing to bring back. */ }
  }

  // Back and Next walk the four sales stages only. Opting out is a separate, deliberate choice.
  function stepStage(c, delta) {
    const i = PIPELINE.findIndex(s => s.id === c?.stage);
    return i < 0 ? null : PIPELINE[i + delta] || null;
  }

  // On a phone the person takes the whole page, and Back returns to the list.
  function syncDetail() {
    $("crm-mounted")?.classList.toggle("is-detail", detailOpen && contacts.length > 0);
  }

  function followBadge(c) {
    const day = followDay(c);
    if (!day || c.optedOut) return "";
    return followUpDue(c) ? `<span class="mod-badge warn">Follow up${day < today() ? ", was " + escH(dayText(day)) : " today"}</span>` : `<span>Follow up ${escH(dayText(day))}</span>`;
  }

  function renderKanban(filtered, total, useCents) {
    const emptyBox = $("crm-pipeline-empty");
    if (emptyBox) {
      if (total > 0 && !filtered.length) {
        emptyBox.hidden = false;
        emptyBox.innerHTML = '<div class="empty mb4"><b>No matching contacts.</b> Try a different search or filter.<div class="emptyact"><button type="button" class="ghost small" id="crm-clear-filters-board">Clear filters</button></div></div>';
      } else {
        emptyBox.hidden = true;
        emptyBox.innerHTML = "";
      }
    }

    const kanban = $("crm-kanban");
    if (!kanban) return;
    const left = kanban.scrollLeft;
    kanban.innerHTML = STAGES.map(st => {
      const colItems = filtered.filter(c => c.stage === st.id);
      const valued = colItems.filter(c => c.dealValue !== null && Number.isFinite(c.dealValue));
      const colSum = valued.reduce((acc, c) => acc + c.dealValue, 0);
      const colTotalText = colItems.length + (valued.length ? " · " + formatUsd(colSum, useCents) : "");

      return `
        <section class="crm-col" data-crm-col="${st.id}" aria-label="${escH(st.colLabel)} column">
          <div class="crm-col-head">
            <h3>${escH(st.colLabel)}</h3>
            <span class="crm-col-total">${escH(colTotalText)}</span>
          </div>
          ${colItems.length ? colItems.slice(0, 100).map(c => {
            const isSel = c.id === selectedId, id = escH(c.id);
            const identity = [c.handle, c.phone, c.email].filter(Boolean).slice(0, 2).join(" · ") || c.channel;
            const step = (delta, label) => { const to = stepStage(c, delta); return `<button type="button" class="ghost small" data-fkey="crm-step${delta}-${id}" data-crm-step="${id}:${delta}" aria-label="${label}: ${to ? "move " + escH(c.name) + " to " + escH(to.label) : "no " + (delta < 0 ? "earlier" : "later") + " stage"}"${to ? "" : " disabled"}>${label}</button>`; };
            return `
              <article class="crm-deal-card${isSel ? " is-selected" : ""}" draggable="true" data-crm-card="${id}" data-crm-stage="${escH(c.stage)}">
                <div class="crm-card-top">
                  <div class="meta"><b>${escH(c.name)}</b>${c.dealValue === null ? "" : `<span class="crm-deal-value">${escH(formatUsd(c.dealValue, useCents))}</span>`}</div>
                  <button type="button" class="crm-grip" data-crm-grip="${id}" data-fkey="crm-grip-${id}" aria-describedby="crm-board-help" aria-label="Move ${escH(c.name)}, now in ${escH(st.label)}" title="Drag to another stage"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><g fill="currentColor"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></g></svg></button>
                </div>
                <div class="desc">${escH(identity)}</div>
                <div class="crm-utm-row">${renderAttributionBadges(c)}${followBadge(c)}</div>
                <select data-crm-move="${id}" data-fkey="crm-stage-${id}" aria-label="Pipeline stage for ${escH(c.name)}">${stageOptions(c.stage)}</select>
                <div class="row">
                  ${c.optedOut ? "" : step(-1, "Back") + step(1, "Next")}
                  <button type="button" class="plain" data-crm-select="${id}" data-fkey="crm-open-${id}" aria-pressed="${isSel}">${isSel ? "Viewing" : "Details"}</button>
                </div>
              </article>
            `;
          }).join("") + (colItems.length > 100 ? `<p class="hintline">And ${colItems.length - 100} more. Search or use the list to see them.</p>` : "") : `<p class="hintline">No contacts</p>`}
        </section>
      `;
    }).join("");
    kanban.scrollLeft = left;
  }

  function render() {
    mount();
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

    const useCents = hasFractionalDeals(contacts);
    const total = contacts.length;
    const activeValued = contacts.filter(c => !c.optedOut && c.stage !== "opted_out" && c.dealValue !== null && Number.isFinite(c.dealValue));
    const activePipelineSum = activeValued.reduce((acc, c) => acc + c.dealValue, 0);
    const activePipelineText = activeValued.length ? formatUsd(activePipelineSum, useCents) : "—";
    const qualified = contacts.filter(c => c.stage === "qualified" || c.stage === "proposal" || c.stage === "customer").length;
    const opted = contacts.filter(c => c.optedOut || c.stage === "opted_out").length;

    $("crm-kpis").innerHTML = `
      <div class="mod-kpi"><div class="mod-kpi-val">${total}</div><div class="mod-kpi-lbl">Total contacts</div></div>
      <div class="mod-kpi"><div class="mod-kpi-val">${escH(activePipelineText)}</div><div class="mod-kpi-lbl">Active pipeline</div></div>
      <div class="mod-kpi"><div class="mod-kpi-val">${qualified}</div><div class="mod-kpi-lbl">Qualified &amp; customers</div></div>
      <div class="mod-kpi"><div class="mod-kpi-val">${opted}</div><div class="mod-kpi-lbl">Opted out (DNC)</div></div>
    `;

    const dueRows = dueFollowUps(), dueBox = $("crm-due");
    dueBox.hidden = !dueRows.length || $("crm-more-filter").value === "due";
    dueBox.innerHTML = dueBox.hidden ? "" : `<p><b>${escH(count(dueRows.length, "follow-up is due", "follow-ups are due"))}.</b> ${escH(dueRows.slice(0, 3).map(r => r.name).join(", ") + (dueRows.length > 3 ? " and " + (dueRows.length - 3) + " more" : ""))}</p>
      <div class="crm-actions"><button type="button" class="ghost small" id="crm-show-due">Show them</button></div>`;

    const twinBox = $("crm-twins");
    twinBox.hidden = !twins.size || $("crm-more-filter").value === "twins";
    twinBox.innerHTML = twinBox.hidden ? "" : `<p><b>${twins.size} contacts may be the same people saved twice.</b> Compare them, then merge or keep both.</p>
      <div class="crm-actions"><button type="button" class="ghost small" id="crm-show-twins">Review</button></div>`;

    const filtered = matchingContacts();
    const exporting = $("crm-export-btn");
    const hasFilter = Boolean($("crm-search").value.trim() || $("crm-stage-filter").value || $("crm-funnel-filter").value || $("crm-more-filter").value);
    exporting.textContent = hasFilter ? "Export matching contacts" : "Export all contacts";
    exporting.disabled = !filtered.length;
    $("crm-export-scope").textContent = filtered.length
      ? filtered.length + " " + (filtered.length === 1 ? "contact" : "contacts") + " in CSV"
      : "No contacts to export";
    $("crm-count").textContent = (filtered.length === total ? total : filtered.length + " of " + total) + " " + (total === 1 ? "contact" : "contacts");

    // Someone who was opened stays open, even when a change moves them out of the current filter.
    const active = filtered.find(c => c.id === selectedId) || (detailOpen && get(selectedId)) || filtered[0] || null;
    if (active?.id !== selectedId) detailOpen = false;
    selectedId = active?.id || null;
    syncDetail();
    $("crm-toolbar").hidden = !total;
    $("crm-view-toggle").hidden = !total;

    if (!filtered.length) {
      $("crm-list").innerHTML = total === 0
        ? `<div class="empty"><b>No contacts yet.</b> Add a person, import a CSV, or bring in people from Outreach, Messages and Comments.
          <div class="emptyact"><button type="button" class="btn small" id="crm-empty-add">Add contact</button><button type="button" class="ghost small" id="crm-empty-import">Import CSV</button><button type="button" class="ghost small" id="crm-empty-sync">Bring people in</button></div></div>`
        : '<div class="empty"><b>No matching contacts.</b> Try a different search or filter.<div class="emptyact"><button type="button" class="ghost small" id="crm-clear-filters">Clear filters</button></div></div>';
    } else {
      $("crm-list").innerHTML = filtered.slice(0, listLimit).map(c => {
        const id = escH(c.id);
        const isActive = c.id === selectedId;
        const hasAttrib = Boolean(c.utmSource || c.utmCampaign || c.funnelName);
        return `<div class="item${isActive ? " selected" : ""}"><div class="main">
          <div class="meta"><b>${escH(c.name)}</b>${followBadge(c)}<span>${escH(c.channel)}</span>${c.dealValue === null ? "" : `<span class="crm-deal-value">${escH(formatUsd(c.dealValue, useCents))}</span>`}${twins.has(c.id) ? '<span class="mod-badge">Possible duplicate</span>' : ""}</div>
          <div class="desc">${escH([c.person, c.handle, c.email, c.phone].filter(Boolean).join(" · ") || c.source)}</div>
          ${hasAttrib ? `<div class="crm-utm-row mt2">${renderAttributionBadges(c)}</div>` : ""}
        </div><div class="acts"><select data-crm-move="${id}" data-fkey="crm-row-stage-${id}" aria-label="Pipeline stage for ${escH(c.name)}">${stageOptions(c.stage)}</select>
          <button type="button" class="ghost small" data-crm-select="${id}" data-fkey="crm-row-open-${id}" aria-label="${isActive ? "Viewing" : "Open"} ${escH(c.name)}" aria-pressed="${isActive}">${isActive ? "Viewing" : "Open"}</button></div></div>`;
      }).join("") + (filtered.length > listLimit ? `<div class="emptyact"><button type="button" class="ghost" id="crm-more-rows">Show ${Math.min(200, filtered.length - listLimit)} more</button></div>` : "");
    }

    if (activeView === "pipeline") renderKanban(filtered, total, useCents);

    window.OmniOverviewGrowth?.refresh();
    $("crm-detail").hidden = !total;
    if (!active) {
      $("crm-detail").innerHTML = '<div class="empty"><b>Select a contact</b> to view or edit their details, deal value, and notes.</div>';
      return;
    }
    renderDetail(active, twins, useCents);
  }

  function renderDetail(active, twins, useCents) {
    const stInfo = stageInfo(active.stage), events = list(active.timeline), shown = timelineAll ? events : events.slice(0, 20);
    const field = (id, label, value, attrs = "") => `<div><label class="flabel" for="crm-detail-${id}">${label}</label><input id="crm-detail-${id}" value="${escH(value)}"${attrs}></div>`;
    const due = followUpDue(active), follow = followDay(active), todo = active.followUpDone ? "" : active.followUpNote;
    $("crm-detail").innerHTML = `
      <button type="button" id="crm-back" class="plain mb4">Back to ${activeView === "pipeline" ? "pipeline" : "directory"}</button>
      <div class="mod-card-head">
        <div>
          <h2 id="crm-detail-title" class="task-target" tabindex="-1">${escH(active.name)}</h2>
          <p class="hintline">${escH([active.person, active.handle, active.email, active.phone].filter(Boolean).join(" · ") || active.channel)}</p>
        </div>
        <div class="row">
          ${active.dealValue === null ? "" : `<span class="crm-deal-value">${escH(formatUsd(active.dealValue, useCents))}</span>`}
          <span class="mod-badge ${stInfo.cls}">${escH(stInfo.label)}</span>
        </div>
      </div>
      ${actionBar(active)}
      ${twinsOf(active, twins).map(([c, why]) => `<div class="crm-note-box"><p><b>Possible duplicate:</b> ${escH([c.name, c.handle !== c.name && c.handle, c.phone || c.email, "from " + list(c.sources).join(" and ")].filter(Boolean).join(", "))}. ${why === "same name" ? "Only the name matches, so check that it is the same person." : "It has the " + escH(why) + "."}</p>
        <div class="crm-actions"><button type="button" class="ghost small" data-crm-twin="${escH(c.id)}">Compare and merge</button><button type="button" class="plain" data-crm-not-twin="${escH(c.id)}">Not the same person</button></div></div>`).join("")}
      ${active.optedOut ? "" : `<form class="crm-follow${due ? " is-due" : ""}" id="crm-follow-form" novalidate>
        <h3>Next follow-up</h3>
        ${follow ? `<p>${due ? "<b>Due now.</b> " : ""}${escH(followText(active))}${todo ? ": " + escH(todo) : ""}</p>` : ""}
        <div class="crm-follow-fields">
          <div><label class="flabel" for="crm-follow-date">Day</label><input id="crm-follow-date" type="date" min="${today()}" value="${escH(follow)}"></div>
          <div><label class="flabel" for="crm-follow-note">What to do</label><input id="crm-follow-note" maxlength="300" value="${escH(todo)}" placeholder="Send the price list"></div>
        </div>
        <div class="crm-actions">
          <button type="submit" class="ghost small" id="crm-follow-save">${follow ? "Save reminder" : "Set reminder"}</button>
          ${follow ? '<button type="button" class="ghost small" id="crm-follow-done">Mark done</button><button type="button" class="plain" id="crm-follow-clear">Remove</button>'
            : '<button type="button" class="plain" data-crm-in="1">Tomorrow</button><button type="button" class="plain" data-crm-in="3">In 3 days</button><button type="button" class="plain" data-crm-in="7">In a week</button>'}
        </div>
      </form>`}
      <form class="crm-note-form" id="crm-note-form">
        <h3>Notes</h3>
        <div class="crm-note-fields"><div><label class="flabel" for="crm-note-kind">Type</label><select id="crm-note-kind">${NOTE_KINDS.map(k => `<option>${k}</option>`).join("")}</select></div>
          <div><label class="flabel" for="crm-note-input">What happened</label><textarea id="crm-note-input" rows="2" maxlength="2000" placeholder="A call note, a reply or the next step"></textarea></div></div>
        <div class="crm-actions"><button type="submit" class="ghost small">Add note</button></div>
      </form>
      <div class="crm-origins"><h3>Where they came from</h3>
        <ul>${originRows(active).map(([where, what, button]) => `<li><span><b>${escH(where)}</b>${what ? " " + escH(what) : ""}</span>${button}</li>`).join("")}</ul>
        ${active.utmSource || active.utmCampaign || active.funnelName ? `<div class="crm-utm-row">${renderAttributionBadges(active)}</div>` : ""}</div>
      <form id="crm-edit-form" novalidate>
        <h3>Details</h3>
        <div class="mod-form-grid">
          ${field("name", "Name", active.name)}
          ${field("person", "Person or company", active.person)}
          ${field("email", "Email", active.email, ' type="email"')}
          ${field("phone", "Phone / WhatsApp", active.phone, ' type="tel" placeholder="+92 300 5550192"')}
          ${field("handle", "Handle", active.handle, ' placeholder="@name"')}
          <div><label class="flabel" for="crm-detail-channel">Primary channel</label><select id="crm-detail-channel">${channelOptions(active.channel)}</select></div>
          <div>
            <label class="flabel" for="crm-detail-stage">Pipeline stage</label>
            <select id="crm-detail-stage" aria-describedby="crm-stage-help">${stageOptions(active.stage)}</select>
          </div>
          ${field("deal", "Deal value (" + currencyCode() + ")", active.dealValue !== null && Number.isFinite(active.dealValue) ? active.dealValue : "", ' type="number" min="0" step="0.01" inputmode="decimal"')}
          ${field("tags", "Tags", (active.tags || []).join(", "), ' placeholder="agency, hot-lead"')}
          ${field("owner", "Owner", active.owner)}
          ${field("website", "Website", active.website, ' inputmode="url" placeholder="brand.com"')}
          ${field("profile", "Profile link", active.profileUrl, ' inputmode="url"')}
          ${field("utm-source", "UTM source", active.utmSource)}
          ${field("utm-campaign", "UTM campaign", active.utmCampaign, ' list="crm-campaign-list"')}
          ${field("funnel", "Funnel / site", active.funnelName, ' list="crm-funnel-list"')}
        </div>
        <p class="hintline" id="crm-stage-help">The stage is saved as soon as you change it. Press Save details for the other fields.</p>
        <p class="out-warn" id="crm-unsaved" role="status" hidden>You have changes that are not saved yet.</p>
        <div class="crm-actions">
          <button type="submit" class="btn small" id="crm-save-detail-btn">Save details</button>
          <button type="button" class="ghost small" id="crm-toggle-optout">${active.optedOut ? "Remove opt-out" : "Mark opted out (DNC)"}</button>
          ${contacts.length > 1 ? '<button type="button" class="ghost small" id="crm-merge-with">Merge with another contact</button>' : ""}
          <button type="button" class="plain danger" id="crm-delete-btn">Delete contact</button>
        </div>
      </form>
      <h3 class="sectitle">Activity timeline (${events.length})</h3>
      <ul class="mod-timeline" id="crm-timeline" tabindex="-1">
        ${shown.map((ev, i) => `<li><div class="mod-timeline-meta">${escH(ev.source)} · ${escH(ev.day ? dayText(String(ev.at).slice(0, 10)) : fmtDate(ev.at))}${NOTE_KINDS.includes(ev.source) ? `<button type="button" class="plain" data-crm-note-del="${escH(ev.at)}|${i}" aria-label="Delete this note">Delete</button>` : ""}</div><div class="crm-event">${escH(ev.text)}</div></li>`).join("")}
      </ul>
      ${events.length > shown.length ? `<button type="button" class="ghost small" id="crm-timeline-more">Show all ${events.length}</button>` : ""}
    `;
    for (const [id, value] of Object.entries(drafts.get(active.id) || {})) if ($(id)) $(id).value = value;
    paintUnsaved();
  }

  window.OmniContacts = {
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
    mergeContacts
  };
  render();
  restoreDrafts();
  if (drafts.size) render();
  window.addEventListener("pagehide", keepDrafts);
  document.addEventListener("visibilitychange", () => { if (document.hidden) keepDrafts(); });
  // Outreach can paint before this file has loaded. Its links to contacts need one more look.
  if ($("s-outreach")?.classList?.contains("active") && typeof renderOutreach === "function") renderOutreach();
})();
