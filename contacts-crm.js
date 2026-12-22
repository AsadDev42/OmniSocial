// Phase 2+: Unified Contacts CRM — merges leads from Sites/Funnels, Outreach,
// Manual Inbox, WhatsApp Inbox, Campaigns, and CSV imports with Kanban Opportunities
// Pipeline, deal values, UTM/campaign attribution, activity timeline, and DNC opt-out.
(() => {
  "use strict";
  const KEY = "sm-contacts";
  const MAX_CONTACTS = 2000;
  const MAX_CSV_BYTES = 5 * 1024 * 1024;
  const STAGES = [
    { id: "lead", label: "Lead", colLabel: "Lead", cls: "accent" },
    { id: "qualified", label: "Qualified", colLabel: "Qualified", cls: "warn" },
    { id: "proposal", label: "Proposal", colLabel: "Proposal", cls: "accent" },
    { id: "customer", label: "Customer", colLabel: "Customer", cls: "ok" },
    { id: "opted_out", label: "Opted out", colLabel: "Opted out (DNC)", cls: "danger" }
  ];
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
    "updated_at"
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
    notes: "note"
  };

  const USD_WHOLE = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  });
  const USD_CENTS = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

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
  const phoneDigits = s => String(s || "").replace(/\D+/g, "");
  const notify = msg => {
    if (typeof toast === "function") toast(msg);
  };

  let contacts = [];
  let selectedId = "";
  let activeView = "list";
  let dragContactId = "";
  let lastImportStatus = "";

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
    const cleaned = String(raw).trim().replace(/^\$\s*/, "").replace(/,/g, "");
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
    return forceCents || !Number.isInteger(n) ? USD_CENTS.format(n) : USD_WHOLE.format(n);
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
      timeline: Array.isArray(raw.timeline) ? raw.timeline.slice(0, 100) : []
    };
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

  function findExisting(payload) {
    const keyEmail = norm(payload.email);
    const keyHandle = norm(payload.handle);
    const keyPhone = phoneDigits(payload.phone);
    const keyName = norm(payload.name);
    const keyChannel = norm(payload.channel);
    const keyHandleChannel = contactChannelKey(payload.channel);
    const hasUniqueKey = Boolean(keyEmail || keyHandle || keyPhone.length >= 7);
    return contacts.find(c =>
      (keyEmail && norm(c.email) === keyEmail) ||
      (keyHandle && norm(c.handle) === keyHandle && contactChannelKey(c.channel) === keyHandleChannel) ||
      (keyPhone.length >= 7 && phoneDigits(c.phone) === keyPhone) ||
      (!hasUniqueKey && keyName && norm(c.name) === keyName && (!keyChannel || norm(c.channel) === keyChannel))
    );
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
      const digits = phoneDigits(c.phone);
      if (digits.length >= 7) keep(phones, digits, c);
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
          (digits.length >= 7 && phones.get(digits)) || null;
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
    const optedOut = Boolean(p.optedOut || normalizeStage(p.stage, false) === "opted_out");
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
      timeline: event ? [event] : [{ at: now, source: p.source || "Manual", text: "Added to Contacts" }]
    };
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
    const selected = upsert(payload, { silent: true, skipLoad: true });
    let reason = "write";
    if (!save(error => { if (error?.name === "QuotaExceededError") reason = "quota"; })) {
      load();
      return { ok: false, reason };
    }
    selectedId = selected.id;
    render();
    return { ok: true, id: selected.id };
  }

  function syncFromWorkspace() {
    const rootEl = $("crm-mounted");
    rootEl?.setAttribute("aria-busy", "true");
    try {
      load();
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
      notify(imported
        ? "Synced " + imported + " new " + (imported === 1 ? "contact" : "contacts") + " from workspace activity"
        : "Everything from Outreach, Messages and Comments is already in Contacts");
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
    const wasOptedOut = Boolean(c.optedOut || c.stage === "opted_out");
    const now = new Date().toISOString();
    const prevStage = c.stage, prevOpt = c.optedOut, prevTimeline = c.timeline, prevUpdated = c.updatedAt, prevSelected = selectedId;
    c.stage = target;
    c.optedOut = target === "opted_out";
    let noteText = "Moved to " + stageInfo(target).label;
    let noteSource = originLabel;
    if (target === "opted_out") {
      noteSource = "Compliance";
      noteText = "Marked as opted out (do-not-contact)";
    } else if (wasOptedOut) {
      noteSource = "Compliance";
      noteText = "Removed opt-out and moved to " + stageInfo(target).label;
    }
    c.timeline = [{ at: now, source: noteSource, text: noteText }, ...(c.timeline || [])].slice(0, 100);
    c.updatedAt = now;
    selectedId = c.id;
    if (!save()) {
      c.stage = prevStage;
      c.optedOut = prevOpt;
      c.timeline = prevTimeline;
      c.updatedAt = prevUpdated;
      selectedId = prevSelected;
      render();
      return false;
    }
    render();
    notify("Moved " + c.name + " to " + stageInfo(target).label);
    return true;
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

  function matchingContacts() {
    const q = ($("crm-search")?.value || "").trim().toLowerCase();
    const digits = /^[+()0-9.\s-]+$/.test(q) ? phoneDigits(q) : "";
    const st = $("crm-stage-filter")?.value || "";
    const inFunnel = funnelFilterTest();
    return contacts.filter(c => {
      if (st && c.stage !== st) return false;
      if (inFunnel && !inFunnel(c)) return false;
      if (!q) return true;
      if (digits.length >= 3 && phoneDigits(c.phone).includes(digits)) return true;
      return [
        c.name,
        c.email,
        c.phone,
        c.handle,
        c.channel,
        c.source,
        c.utmSource,
        c.utmCampaign,
        c.funnelName,
        ...(c.tags || [])
      ].join(" ").toLowerCase().includes(q);
    });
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
        c.updatedAt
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
      } else if (ch === ",") {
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

  function importCsvText(csvText, beforeRead, defaults = {}) {
    const rows = parseCsv(csvText);
    if (!rows.length) {
      const msg = "This CSV file is empty";
      setImportStatus(msg);
      notify(msg);
      return { ok: false, added: 0, merged: 0, skipped: 0, message: msg };
    }
    if (rows.length < 2) {
      const msg = "This CSV only has headers and no contact rows";
      setImportStatus(msg);
      notify(msg);
      return { ok: false, added: 0, merged: 0, skipped: 0, message: msg };
    }

    const colMap = rows[0].map(h => {
      const key = String(h || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "");
      return CSV_HEADER_MAP[key] || "";
    });
    const hasIdentityCol = colMap.some(k => ["name", "firstName", "email", "phone", "handle", "contact"].includes(k));
    if (!hasIdentityCol) {
      const msg = "Couldn't find any contact columns. Include at least one column for name, email, phone, or handle.";
      setImportStatus(msg);
      notify(msg);
      return { ok: false, added: 0, merged: 0, skipped: rows.length - 1, message: msg };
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
    let added = 0;
    let merged = 0;
    let skipped = 0;
    let capped = 0;
    const funnels = new Map(savedFunnels().map(p => [norm(p.name), p]));

    for (let r = 1; r < rows.length; r++) {
      const cells = rows[r];
      const rec = {};
      for (let c = 0; c < colMap.length; c++) {
        const field = colMap[c];
        if (!field) continue;
        const val = String(cells[c] ?? "").trim();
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
      if (!combinedName && !email && !phone && !handle) {
        skipped++;
        continue;
      }

      const rawDeal = parseDealValue(rec.dealValue);
      const optedOut = parseBool(rec.optedOut) || normalizeStage(rec.stage, false) === "opted_out";
      const stage = normalizeStage(rec.stage, optedOut);
      const tags = rec.tags ? rec.tags.split(/[,;|]/).map(t => t.trim()).filter(Boolean) : [];
      if (/^[ab]$/i.test(rec.variant || "")) tags.push("variant-" + rec.variant.toLowerCase());
      const payload = {
        name: combinedName || handle || email || phone,
        email,
        phone,
        handle,
        channel: rec.channel || (fromForm ? "Website / Funnel" : "Instagram"),
        source: rec.source || (fromForm && formSource ? formSource : "CSV import"),
        stage,
        optedOut,
        dealValue: rawDeal === undefined ? null : rawDeal,
        utmSource: rec.utmSource || "",
        utmCampaign: rec.utmCampaign || "",
        funnelName,
        funnelId: funnel?.id || "",
        tags,
        owner: rec.owner || "",
        note: rec.note || (fromForm ? "Lead form entry imported" : "Imported from CSV")
      };

      const existing = findExisting(payload);
      if (existing) {
        // The same form export is often opened again next month. Do not repeat its history.
        upsert(payload, { silent: true, skipLoad: true, dedupeTimeline: fromForm });
        merged++;
      } else if (contacts.length >= MAX_CONTACTS) {
        capped++;
        skipped++;
      } else {
        upsert(payload, { silent: true, skipLoad: true });
        added++;
      }
    }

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
    notify(msg);
    return { ok: added > 0 || merged > 0, added, merged, skipped, message: msg };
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
    const match = contacts.find(c => c.id === id);
    if (match && revealFromOutside) {
      const searchEl = $("crm-search");
      const stageEl = $("crm-stage-filter");
      if (stageEl && stageEl.value && stageEl.value !== match.stage) stageEl.value = "";
      if (searchEl && searchEl.value) searchEl.value = "";
      const inFunnel = funnelFilterTest();
      if (inFunnel && !inFunnel(match)) $("crm-funnel-filter").value = "";
    }
    selectedId = id;
    render();
    const title = $("crm-detail-title");
    if (!title) return;
    title.focus({ preventScroll: true });
    title.scrollIntoView({ block: "start", behavior: "instant" });
  }

  function clearFilters() {
    if ($("crm-search")) $("crm-search").value = "";
    if ($("crm-stage-filter")) $("crm-stage-filter").value = "";
    if ($("crm-funnel-filter")) $("crm-funnel-filter").value = "";
    render();
    $("crm-search")?.focus();
  }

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
              <select id="crm-channel"><option>Instagram</option><option>WhatsApp Business</option><option>Facebook Page</option><option>LinkedIn Profile</option><option>TikTok</option><option>YouTube</option><option>Website / Funnel</option></select>
            </div>
            <div><label class="flabel" for="crm-stage">Pipeline stage</label>
              <select id="crm-stage">${STAGES.map(s => `<option value="${s.id}">${escH(s.label)}</option>`).join("")}</select>
            </div>
            <div><label class="flabel" for="crm-deal-value">Deal value (USD)</label><input id="crm-deal-value" type="number" min="0" step="0.01" inputmode="decimal" placeholder="1200"></div>
            <div><label class="flabel" for="crm-utm-source">UTM source</label><input id="crm-utm-source" placeholder="instagram"></div>
            <div><label class="flabel" for="crm-utm-campaign">UTM campaign</label><input id="crm-utm-campaign" list="crm-campaign-list" placeholder="q1-launch"></div>
            <div><label class="flabel" for="crm-funnel">Funnel / site</label><input id="crm-funnel" list="crm-funnel-list" placeholder="Lead Magnet Funnel"></div>
            <div><label class="flabel" for="crm-tags">Tags</label><input id="crm-tags" placeholder="agency, hot-lead"></div>
          </div>
          <datalist id="crm-campaign-list"></datalist>
          <datalist id="crm-funnel-list"></datalist>
          <div class="row mt3">
            <button type="submit" class="btn" aria-describedby="crm-add-error">Save contact</button>
            <button type="button" class="ghost" id="crm-add-cancel">Close</button>
          </div>
          <p class="hintline mt2" id="crm-add-error" role="alert" hidden></p>
        </form>
        <details class="crm-data-tools" id="crm-data-tools">
          <summary>Import, export &amp; sync</summary>
          <div class="row">
            <button type="button" class="ghost" id="crm-sync-btn">Sync Outreach, Messages &amp; Comments</button>
            <button type="button" class="ghost" id="crm-import-btn" aria-describedby="crm-import-status">Import CSV</button>
            <input type="file" id="crm-import-file" accept=".csv,text/csv" class="sr-file" aria-label="Import contacts CSV">
            <button type="button" class="ghost" id="crm-export-btn" aria-describedby="crm-export-scope">Export all contacts</button>
            <span class="desc" id="crm-export-scope"></span>
          </div>
        </details>
        <p class="hintline mb4" id="crm-import-status" role="status" hidden></p>
        <div class="crm-view-toggle mb4" id="crm-view-toggle" role="group" aria-label="Contacts view">
          <button type="button" id="crm-view-list" data-crm-view="list" aria-pressed="true" class="is-active">List</button>
          <button type="button" id="crm-view-pipeline" data-crm-view="pipeline" aria-pressed="false">Pipeline</button>
        </div>
        <div class="toolbar">
          <input id="crm-search" type="search" placeholder="Search names, phones, UTMs or tags" aria-label="Search contacts">
          <select id="crm-stage-filter" aria-label="Filter contacts by stage">
            <option value="">All stages</option>
            ${STAGES.map(s => `<option value="${s.id}">${escH(s.label)}</option>`).join("")}
          </select>
          <select id="crm-funnel-filter" aria-label="Filter contacts by funnel" hidden></select>
          <span class="resultcount" id="crm-count" role="status"></span>
        </div>
        <div id="crm-pipeline-wrap" class="mb4" hidden>
          <div class="mod-kpi-strip" id="crm-kpis"></div>
          <div id="crm-pipeline-empty" hidden></div>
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
      reader.addEventListener("load", () => importCsvText(String(reader.result || ""), beforeRead));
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

    $("crm-search").addEventListener("input", render);
    $("crm-stage-filter").addEventListener("change", render);
    $("crm-funnel-filter").addEventListener("change", render);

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
      error.hidden = true;
      error.textContent = "";
      const name = $("crm-name").value.trim();
      const email = $("crm-email").value.trim();
      const phone = $("crm-phone").value.trim();
      const handle = $("crm-handle").value.trim();
      if (!name && !email && !handle && !phone) {
        $("crm-name")?.focus();
        return notify("Add at least a name, email, phone number, or handle");
      }
      const dealValue = parseDealValue($("crm-deal-value").value);
      if (dealValue === undefined) {
        $("crm-deal-value")?.focus();
        return notify("Enter 0 or more for the deal value, or leave it blank");
      }
      const stage = $("crm-stage").value || "lead";
      const tags = $("crm-tags").value.split(",").map(t => t.trim()).filter(Boolean);
      const result = saveManualSource({
        name: name || handle || email || phone,
        email,
        phone,
        handle,
        channel: $("crm-channel").value,
        source: "Manual entry",
        stage,
        optedOut: stage === "opted_out",
        dealValue,
        utmSource: $("crm-utm-source").value.trim(),
        utmCampaign: $("crm-utm-campaign").value.trim(),
        funnelName: $("crm-funnel").value.trim(),
        tags
      });
      if (!result.ok) {
        const message = {
          read: "We couldn’t read your contact list. Copy these details before reloading.",
          capacity: "Your list can hold up to 2,000 contacts. Back up your contacts before removing an entry.",
          quota: "Browser storage is full. Back up your data before freeing space, then try again.",
          write: "Check that this browser allows storage, then try again."
        };
        error.hidden = false;
        error.textContent = "Contact not saved. " + message[result.reason];
        return;
      }
      $("crm-add-form").reset();
      toggleAddForm(false);
      notify("Contact saved");
    });

    $("crm-list").addEventListener("click", e => {
      if (e.target.closest("#crm-clear-filters")) {
        clearFilters();
        return;
      }
      const btn = e.target.closest("[data-crm-select]");
      if (btn) {
        openContact(btn.dataset.crmSelect, { revealFromOutside: false });
      }
    });

    $("crm-pipeline-empty").addEventListener("click", e => {
      if (e.target.closest("#crm-clear-filters-board")) clearFilters();
    });

    const kanban = $("crm-kanban");
    kanban.addEventListener("click", e => {
      const stepBtn = e.target.closest("[data-crm-step]");
      if (stepBtn) {
        const parts = stepBtn.dataset.crmStep.split(":");
        const id = parts[0];
        const delta = Number(parts[1]);
        const c = contacts.find(x => x.id === id);
        if (!c) return;
        const idx = STAGES.findIndex(s => s.id === c.stage);
        const next = STAGES[idx + delta];
        if (next) moveStage(c.id, next.id, "Pipeline board");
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
      if (sel) moveStage(sel.dataset.crmMove, sel.value, "Pipeline board");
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

    kanban.addEventListener("dragover", e => {
      const col = e.target.closest("[data-crm-col]");
      if (!col) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
      kanban.querySelectorAll("[data-crm-col].is-dragover").forEach(el => {
        if (el !== col) el.classList.remove("is-dragover");
      });
      col.classList.add("is-dragover");
    });

    kanban.addEventListener("dragleave", e => {
      const col = e.target.closest("[data-crm-col]");
      if (col && !col.contains(e.relatedTarget)) col.classList.remove("is-dragover");
    });

    kanban.addEventListener("drop", e => {
      const col = e.target.closest("[data-crm-col]");
      kanban.querySelectorAll(".is-dragover").forEach(el => el.classList.remove("is-dragover"));
      if (!col) return;
      e.preventDefault();
      const id = dragContactId || e.dataTransfer?.getData("text/plain") || "";
      dragContactId = "";
      if (id && col.dataset.crmCol) moveStage(id, col.dataset.crmCol, "Pipeline board");
    });

    kanban.addEventListener("dragend", () => {
      dragContactId = "";
      kanban.querySelectorAll(".is-dragging, .is-dragover").forEach(el => {
        el.classList.remove("is-dragging");
        el.classList.remove("is-dragover");
      });
    });

    $("crm-detail").addEventListener("click", async e => {
      if (e.target.closest("#crm-back")) {
        const container = $(activeView === "pipeline" ? "crm-kanban" : "crm-list");
        const selected = container.querySelector('[data-crm-select][aria-pressed="true"]');
        const target = selected || $("crm-search");
        target.focus({ preventScroll: true });
        target.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
        return;
      }
      const openFunnel = e.target.closest("#crm-open-funnel");
      if (openFunnel) {
        window.OmniSites?.openProject?.(openFunnel.dataset.funnel);
        return;
      }
      const c = contacts.find(x => x.id === selectedId);
      if (!c) return;
      if (e.target.closest("#crm-toggle-optout")) {
        const prevOpt = c.optedOut, prevStage = c.stage, prevTimeline = c.timeline, prevUpdated = c.updatedAt;
        c.optedOut = !c.optedOut;
        c.stage = c.optedOut ? "opted_out" : "lead";
        const now = new Date().toISOString();
        c.timeline = [
          { at: now, source: "Compliance", text: c.optedOut ? "Marked as opted out (do-not-contact)" : "Removed opt-out" },
          ...(c.timeline || [])
        ].slice(0, 100);
        c.updatedAt = now;
        if (!save()) {
          c.optedOut = prevOpt; c.stage = prevStage; c.timeline = prevTimeline; c.updatedAt = prevUpdated;
          render();
          return;
        }
        render();
        notify(c.optedOut ? "Marked as opted out (DNC)" : "Removed opt-out and moved back to Lead");
      } else if (e.target.closest("#crm-delete-btn")) {
        const ok = typeof askConfirm === "function"
          ? await askConfirm(`Delete "${c.name}" and their activity timeline from Contacts?`, { safeDefault: true })
          : true;
        if (!ok) return;
        const prevContacts = contacts.slice();
        const prevSelected = selectedId;
        contacts = contacts.filter(x => x.id !== c.id);
        selectedId = contacts[0]?.id || "";
        if (!save()) {
          contacts = prevContacts;
          selectedId = prevSelected;
          render();
          return;
        }
        render();
        notify("Contact deleted");
      }
    });

    $("crm-detail").addEventListener("change", e => {
      const c = contacts.find(x => x.id === selectedId);
      if (!c) return;
      if (e.target.id === "crm-detail-stage") {
        moveStage(c.id, e.target.value, "Pipeline");
      }
    });

    $("crm-detail").addEventListener("submit", e => {
      const c = contacts.find(x => x.id === selectedId);
      if (!c) return;
      if (e.target.id === "crm-edit-form") {
        e.preventDefault();
        const dealValue = parseDealValue($("crm-detail-deal")?.value);
        if (dealValue === undefined) {
          $("crm-detail-deal")?.focus();
          return notify("Enter 0 or more for the deal value, or leave it blank");
        }
        const prevDeal = c.dealValue;
        const nextHandle = ($("crm-detail-handle")?.value || "").trim();
        const nextEmail = ($("crm-detail-email")?.value || "").trim();
        const nextPhone = ($("crm-detail-phone")?.value || "").trim();
        const nextUtmSource = ($("crm-detail-utm-source")?.value || "").trim();
        const nextUtmCampaign = ($("crm-detail-utm-campaign")?.value || "").trim();
        const nextFunnel = ($("crm-detail-funnel")?.value || "").trim();
        const nextTags = ($("crm-detail-tags")?.value || "").split(",").map(t => t.trim()).filter(Boolean);

        const changes = [];
        if (prevDeal !== dealValue) {
          changes.push("deal value " + formatUsd(dealValue, dealValue !== null && !Number.isInteger(dealValue)));
        }
        if (c.utmSource !== nextUtmSource || c.utmCampaign !== nextUtmCampaign || c.funnelName !== nextFunnel) {
          changes.push("attribution");
        }
        const prevFields = {
          handle: c.handle, email: c.email, phone: c.phone, dealValue: c.dealValue,
          utmSource: c.utmSource, utmCampaign: c.utmCampaign, funnelName: c.funnelName, funnelId: c.funnelId,
          tags: c.tags, updatedAt: c.updatedAt, timeline: c.timeline
        };
        c.handle = nextHandle;
        c.email = nextEmail;
        c.phone = nextPhone;
        c.dealValue = dealValue;
        c.utmSource = nextUtmSource;
        c.utmCampaign = nextUtmCampaign;
        if (norm(c.funnelName) !== norm(nextFunnel)) c.funnelId = savedFunnels().find(p => norm(p.name) === norm(nextFunnel))?.id || "";
        c.funnelName = nextFunnel;
        c.tags = nextTags;
        const now = new Date().toISOString();
        c.updatedAt = now;
        if (changes.length) {
          c.timeline = [
            { at: now, source: "Details", text: "Updated " + changes.join(" and ") },
            ...(c.timeline || [])
          ].slice(0, 100);
        }
        if (!save()) {
          Object.assign(c, prevFields);
          render();
          return;
        }
        render();
        notify("Contact details saved");
        return;
      }

      if (e.target.id === "crm-note-form") {
        e.preventDefault();
        const input = $("crm-note-input");
        if (!input || !input.value.trim()) return;
        const prevTimeline = c.timeline, prevUpdated = c.updatedAt;
        const now = new Date().toISOString();
        c.timeline = [{ at: now, source: "Note", text: input.value.trim() }, ...(c.timeline || [])].slice(0, 100);
        c.updatedAt = now;
        if (!save()) {
          c.timeline = prevTimeline;
          c.updatedAt = prevUpdated;
          return;
        }
        render();
        notify("Note added");
      }
    });
  }

  function renderKanban(filtered, total, useCents) {
    const emptyBox = $("crm-pipeline-empty");
    if (emptyBox) {
      if (total > 0 && !filtered.length) {
        emptyBox.hidden = false;
        emptyBox.innerHTML = '<div class="empty mb4"><b>No matching contacts.</b> Try a different search or stage filter.<div class="emptyact"><button type="button" class="ghost small" id="crm-clear-filters-board">Clear filters</button></div></div>';
      } else {
        emptyBox.hidden = true;
        emptyBox.innerHTML = "";
      }
    }

    const kanban = $("crm-kanban");
    if (!kanban) return;
    kanban.innerHTML = STAGES.map((st, stageIdx) => {
      const colItems = filtered.filter(c => c.stage === st.id);
      const valued = colItems.filter(c => c.dealValue !== null && Number.isFinite(c.dealValue));
      const colSum = valued.reduce((acc, c) => acc + c.dealValue, 0);
      const colTotalText = colItems.length + " · " + (valued.length ? formatUsd(colSum, useCents) : "—");
      const prevSt = stageIdx > 0 ? STAGES[stageIdx - 1] : null;
      const nextSt = stageIdx < STAGES.length - 1 ? STAGES[stageIdx + 1] : null;

      return `
        <section class="crm-col" data-crm-col="${st.id}" aria-label="${escH(st.colLabel)} column">
          <div class="crm-col-head">
            <h3>${escH(st.colLabel)}</h3>
            <span class="crm-col-total">${escH(colTotalText)}</span>
          </div>
          ${colItems.length ? colItems.map(c => {
            const isSel = c.id === selectedId;
            const identity = [c.handle, c.phone, c.email].filter(Boolean).slice(0, 2).join(" · ") || c.channel;
            return `
              <article class="crm-deal-card${isSel ? " is-selected" : ""}" draggable="true" data-crm-card="${escH(c.id)}" data-crm-stage="${escH(c.stage)}">
                <div class="meta">
                  <b>${escH(c.name)}</b>
                  <span class="crm-deal-value">${escH(formatUsd(c.dealValue, useCents))}</span>
                </div>
                <div class="desc">${escH(identity)}</div>
                <div class="crm-utm-row">${renderAttributionBadges(c)}</div>
                <select data-crm-move="${escH(c.id)}" aria-label="Pipeline stage for ${escH(c.name)}">
                  ${STAGES.map(opt => `<option value="${opt.id}"${c.stage === opt.id ? " selected" : ""}>${escH(opt.label)}</option>`).join("")}
                </select>
                <div class="row">
                  <button type="button" class="ghost small" data-crm-step="${escH(c.id)}:-1" aria-label="${prevSt ? "Move " + escH(c.name) + " to " + escH(prevSt.label) : "No previous stage"}"${prevSt ? "" : " disabled"}>Back</button>
                  <button type="button" class="ghost small" data-crm-step="${escH(c.id)}:1" aria-label="${nextSt ? "Move " + escH(c.name) + " to " + escH(nextSt.label) : "No next stage"}"${nextSt ? "" : " disabled"}>Next</button>
                  <button type="button" class="plain" data-crm-select="${escH(c.id)}" aria-pressed="${isSel}">${isSel ? "Viewing" : "Details"}</button>
                </div>
              </article>
            `;
          }).join("") : `<p class="hintline">No contacts</p>`}
        </section>
      `;
    }).join("");
  }

  function render() {
    mount();
    renderedContactSource = undefined;
    load(false, raw => { renderedContactSource = raw; });
    syncViewControls();
    refreshAttributionDatalists();
    refreshFunnelFilter();

    const navCount = $("nav-contacts");
    if (navCount) navCount.textContent = contacts.length ? String(contacts.length) : "";
    const sec = $("s-contacts");
    if (!sec || !$("crm-kpis")) return;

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

    const filtered = matchingContacts();
    const exporting = $("crm-export-btn");
    const hasFilter = Boolean($("crm-search").value.trim() || $("crm-stage-filter").value || $("crm-funnel-filter").value);
    exporting.textContent = hasFilter ? "Export matching contacts" : "Export all contacts";
    exporting.disabled = !filtered.length;
    $("crm-export-scope").textContent = filtered.length
      ? filtered.length + " " + (filtered.length === 1 ? "contact" : "contacts") + " in CSV"
      : "No contacts to export";
    $("crm-count").textContent = (filtered.length === total ? total : filtered.length + " of " + total) + " " + (total === 1 ? "contact" : "contacts");

    const active = filtered.find(c => c.id === selectedId) || filtered[0] || null;
    selectedId = active?.id || null;

    if (!filtered.length) {
      $("crm-list").innerHTML = total === 0
        ? '<div class="empty"><b>No contacts yet.</b> Choose Add contact, import a CSV, or sync people from Outreach, Messages and Comments.</div>'
        : '<div class="empty"><b>No matching contacts.</b> Try a different search or stage filter.<div class="emptyact"><button type="button" class="ghost small" id="crm-clear-filters">Clear filters</button></div></div>';
    } else {
      $("crm-list").innerHTML = filtered.map(c => {
        const s = stageInfo(c.stage);
        const isActive = c.id === selectedId;
        const hasAttrib = Boolean(c.utmSource || c.utmCampaign || c.funnelName);
        return `<div class="item${isActive ? " selected" : ""}"><div class="main">
          <div class="meta"><b>${escH(c.name)}</b><span class="mod-badge ${s.cls}">${escH(s.label)}</span><span>${escH(c.channel)}</span><span class="crm-deal-value">${escH(formatUsd(c.dealValue, useCents))}</span></div>
          <div class="desc">${escH([c.handle, c.email, c.phone].filter(Boolean).join(" · ") || c.source)}</div>
          ${hasAttrib ? `<div class="crm-utm-row mt2">${renderAttributionBadges(c)}</div>` : ""}
        </div><div class="acts"><button type="button" class="ghost small" data-crm-select="${escH(c.id)}" aria-pressed="${isActive}">${isActive ? "Viewing" : "Open"}</button></div></div>`;
      }).join("");
    }

    renderKanban(filtered, total, useCents);

    window.OmniOverviewGrowth?.refresh();
    if (!active) {
      $("crm-detail").innerHTML = '<div class="empty"><b>Select a contact</b> to view or edit their details, deal value, and notes.</div>';
      return;
    }

    const stInfo = stageInfo(active.stage);
    const activeFunnel = savedFunnels().find(p => belongsToFunnel(active, p));
    $("crm-detail").innerHTML = `
      <div class="mod-card-head">
        <div>
          <h2 id="crm-detail-title" class="task-target" tabindex="-1">${escH(active.name)}</h2>
          <p class="hintline">${escH([active.channel, "Source: " + active.source].join(" · "))}</p>
        </div>
        <div class="row">
          <span class="crm-deal-value">${escH(formatUsd(active.dealValue, useCents))}</span>
          <span class="mod-badge ${stInfo.cls}">${escH(stInfo.label)}</span>
        </div>
      </div>
      <button type="button" id="crm-back" class="plain mb4">Back to ${activeView === "pipeline" ? "pipeline" : "directory"}</button>
      <div class="crm-utm-row mb4">${renderAttributionBadges(active)}${activeFunnel ? `<button type="button" class="plain" id="crm-open-funnel" data-funnel="${escH(activeFunnel.id)}">Open funnel</button>` : ""}</div>
      <form id="crm-edit-form" novalidate>
        <div class="mod-form-grid">
          <div><label class="flabel" for="crm-detail-handle">Handle</label><input id="crm-detail-handle" value="${escH(active.handle)}" placeholder="—"></div>
          <div><label class="flabel" for="crm-detail-email">Email</label><input id="crm-detail-email" type="email" value="${escH(active.email)}" placeholder="—"></div>
          <div><label class="flabel" for="crm-detail-phone">Phone / WhatsApp</label><input id="crm-detail-phone" type="tel" value="${escH(active.phone)}" placeholder="—"></div>
          <div>
            <label class="flabel" for="crm-detail-stage">Pipeline stage</label>
            <select id="crm-detail-stage">${STAGES.map(s => `<option value="${s.id}"${active.stage === s.id ? " selected" : ""}>${escH(s.label)}</option>`).join("")}</select>
          </div>
          <div><label class="flabel" for="crm-detail-deal">Deal value (USD)</label><input id="crm-detail-deal" type="number" min="0" step="0.01" inputmode="decimal" value="${active.dealValue !== null && Number.isFinite(active.dealValue) ? escH(active.dealValue) : ""}" placeholder="—"></div>
          <div><label class="flabel" for="crm-detail-utm-source">UTM source</label><input id="crm-detail-utm-source" value="${escH(active.utmSource)}" placeholder="—"></div>
          <div><label class="flabel" for="crm-detail-utm-campaign">UTM campaign</label><input id="crm-detail-utm-campaign" list="crm-campaign-list" value="${escH(active.utmCampaign)}" placeholder="—"></div>
          <div><label class="flabel" for="crm-detail-funnel">Funnel / site</label><input id="crm-detail-funnel" list="crm-funnel-list" value="${escH(active.funnelName)}" placeholder="—"></div>
          <div><label class="flabel" for="crm-detail-tags">Tags</label><input id="crm-detail-tags" value="${escH((active.tags || []).join(", "))}" placeholder="agency, hot-lead"></div>
        </div>
        ${active.tags?.length ? `<div class="row mt3">${active.tags.map(t => `<span class="mod-badge">${escH(t)}</span>`).join("")}</div>` : ""}
        <div class="row mt3">
          <button type="submit" class="btn small" id="crm-save-detail-btn">Save details</button>
          <button type="button" class="ghost small" id="crm-toggle-optout">${active.optedOut ? "Remove opt-out" : "Mark opted out (DNC)"}</button>
          <button type="button" class="plain" id="crm-delete-btn">Delete contact</button>
        </div>
      </form>
      <form class="row mt4" id="crm-note-form">
        <input id="crm-note-input" class="flex1" placeholder="Add a call note, reply summary, or next step" aria-label="Add a note">
        <button type="submit" class="btn">Add note</button>
      </form>
      <h3 class="sectitle">Activity timeline (${(active.timeline || []).length})</h3>
      <ul class="mod-timeline">
        ${(active.timeline || []).map(ev => `<li><div class="mod-timeline-meta">${escH(ev.source)} · ${escH(fmtDate(ev.at))}</div><div>${escH(ev.text)}</div></li>`).join("")}
      </ul>
    `;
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
    moveStage
  };
  render();
})();
