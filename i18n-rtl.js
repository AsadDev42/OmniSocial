/* OmniSocial Phase 6 Internationalization (6 Locales + RTL/LTR + 12h/24h),
   Server Notifications & Digest Preferences Drawer, System Announcements Banner,
   White-Label Tenant Branding & Headless Embed, and SuperAdmin Ops Diagnostics
   (window.OmniI18n — PZ-068, PZ-115, PZ-116, PZ-117, PZ-119).

   Mounts cleanly into .shell-header-actions, #main (announcements), and #s-settings (.settings-layout)
   with zero bytes added to index.html and zero mutations to frozen brand/* assets.
   Strict Zero-CDN CSP: pure DOM createElement/createElementNS, textContent, addEventListener,
   existing shadcn.css / workspace.css / shell-chrome.css classes, and strictly in-memory
   handling of one-time headless embed tokens (never persisted in browser storage). */
(() => {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  const LOCALE_KEY = "sm-locale";
  const TIME_FMT_KEY = "sm-time-format";
  const DISMISSED_ANN_KEY = "sm-dismissed-announcements";
  const LOCAL_PREFS_KEY = "sm-notif-prefs-local";
  const CONTROL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g;

  const LOCALES = Object.freeze([
    { code: "en", name: "English", nativeName: "English", short: "EN", dir: "ltr" },
    { code: "ur", name: "Urdu", nativeName: "اردو", short: "اردو", dir: "rtl" },
    { code: "ar", name: "Arabic", nativeName: "العربية", short: "عربي", dir: "rtl" },
    { code: "es", name: "Spanish", nativeName: "Español", short: "ES", dir: "ltr" },
    { code: "fr", name: "French", nativeName: "Français", short: "FR", dir: "ltr" },
    { code: "de", name: "German", nativeName: "Deutsch", short: "DE", dir: "ltr" },
  ]);

  const LOCALE_MAP = Object.freeze(
    LOCALES.reduce((acc, item) => {
      acc[item.code] = item;
      return acc;
    }, Object.create(null))
  );

  const DIGEST_FREQUENCIES = Object.freeze(["instant", "daily", "weekly", "off"]);

  const NOTIFICATION_EVENTS = Object.freeze([
    { key: "post.published", labelKey: "evtPostPublished" },
    { key: "post.failed", labelKey: "evtPostFailed" },
    { key: "approval.requested", labelKey: "evtApprovalRequested" },
    { key: "agent.trust_alert", labelKey: "evtAgentTrustAlert" },
    { key: "workspace.invited", labelKey: "evtWorkspaceInvited" },
  ]);

  const DICTIONARY = Object.freeze({
    en: {
      navGroupWork: "Daily work",
      navGroupAudience: "Conversations",
      navGroupGrowth: "Growth",
      navGroupWorkspace: "Workspace",
      navDashboard: "Overview",
      navComposer: "Compose",
      navQueue: "Queue",
      navCalendar: "Calendar",
      navLibrary: "Library",
      navContacts: "Contacts",
      navOutreach: "Outreach",
      navWhatsapp: "WhatsApp",
      navAnalytics: "Analytics",
      navCompetitors: "Competitors",
      navCampaigns: "Campaigns & AI",
      navSites: "Sites & Funnels",
      navAccounts: "Accounts",
      navTeam: "Team",
      navSettings: "Settings",
      navMore: "More",
      searchWorkspace: "Search workspace",
      searchShort: "Search",
      newPost: "New post",
      nextInQueue: "Next in your queue",
      postStatus: "Post status",
      followUpsDue: "Follow-ups due",
      followersByPlatform: "Followers by platform",
      settingsTitle: "Settings",
      settingsSub: "Manage sign-in, scheduling and personal data",
      accountAndSync: "Account and sync",
      dataBackup: "Data backup",
      useLocalPlanner: "Use local planner",
      signInOrCreate: "Sign in or create account",
      // Phase 6 UI
      i18nTitle: "Language, RTL & Time Format",
      i18nSub: "Switch interface language, automatic LTR/RTL layout direction, and 12-hour or 24-hour clock format. Saved locally in non-secret UI preferences.",
      languageLabel: "Interface language",
      directionLabel: "Layout direction",
      directionLtr: "Left-to-right (LTR)",
      directionRtl: "Right-to-left (RTL)",
      timeFormatLabel: "Time format",
      time12h: "12-hour (AM/PM)",
      time24h: "24-hour (00:00–23:59)",
      clockPreviewLabel: "Formatted sample",
      resetEnglish: "Reset to English",
      notifTitle: "Notifications & Email Digest",
      notifSub: "Manage server notifications, active system announcements, and batched email digest preferences.",
      openInboxDrawer: "Open notifications drawer",
      refreshBtn: "Refresh",
      markAllRead: "Mark all read",
      markRead: "Mark read",
      unreadBadge: "unread",
      allTab: "Inbox",
      announcementsTab: "Announcements",
      digestTab: "Digest preferences",
      unreadOnlyFilter: "Unread only",
      noNotifications: "No notifications to display.",
      noAnnouncements: "No active system announcements.",
      signInForServerNotifs: "Sign in to your workspace server to sync in-app notifications, email digests, and announcements. Preferences changed here stay saved locally until you sign in.",
      digestFreqLabel: "Email digest frequency",
      freqInstant: "Instant",
      freqDaily: "Daily digest",
      freqWeekly: "Weekly digest",
      freqOff: "Off",
      inAppEnabled: "In-app notifications enabled",
      emailEnabled: "Email notifications enabled",
      eventTriggersLabel: "Notification event triggers",
      evtPostPublished: "Post published receipt",
      evtPostFailed: "Post publish failure or verify-hold",
      evtApprovalRequested: "HITL / client approval requested",
      evtAgentTrustAlert: "Agent Ed25519 trust or revocation alert",
      evtWorkspaceInvited: "Workspace invitation received",
      quietStartLabel: "Quiet hours start (HH:MM)",
      quietEndLabel: "Quiet hours end (HH:MM)",
      timezoneLabel: "Digest timezone (IANA)",
      savePrefs: "Save preferences",
      prefsSaved: "Notification preferences saved.",
      prefsSavedLocal: "Saved locally (sign in to sync with server).",
      dismiss: "Dismiss",
      close: "Close",
      // White-label
      wlTitle: "White-Label Branding & Headless Embed",
      wlSub: "Configure self-hosted workspace branding and optional headless embed tokens without modifying frozen OmniSocial brand assets.",
      wlBrandName: "Workspace brand name",
      wlSupportUrl: "Support URL (HTTPS)",
      wlCustomDomain: "Custom domain",
      wlLogoUrl: "Tenant logo URL (HTTPS)",
      wlAccentColor: "Accent hex color",
      wlOrigins: "Allowed embed origins (comma-separated HTTPS URLs)",
      wlHidePoweredBy: "Hide 'Powered by OmniSocial' footer in embeds",
      wlSave: "Save branding",
      wlSaved: "Tenant branding saved.",
      wlFrozenNote: "Frozen repo brand/* SVG/icon assets stay untouched. Customizations apply strictly at runtime per workspace.",
      wlEmbedTitle: "Mint headless embed token",
      wlEmbedDisabled: "Headless embedding is disabled on this server (set OMNI_ENTERPRISE_EMBED=1 to enable).",
      wlEmbedOrigin: "Target embed origin",
      wlEmbedExtUser: "External user ID (optional)",
      wlEmbedTtl: "Token TTL (seconds)",
      wlMintToken: "Mint embed token",
      wlTokenNotice: "One-time headless embed token (stored in memory only — copy now, cleared on dismiss or reload):",
      wlCopyToken: "Copy token",
      // SuperAdmin
      saTitle: "SuperAdmin Operations & Diagnostics",
      saSub: "Visible only to configured OMNI_SUPERADMIN_EMAILS accounts. Inspect server health, export secret-redacted post debug bundles, and manage system announcements.",
      saLoadHealth: "Refresh health overview",
      saUsers: "Users",
      saWorkspaces: "Workspaces",
      saPosts: "Posts",
      saConnections: "Connections",
      saDeadLetters: "Dead letters",
      saActiveAnn: "Active notices",
      saRecentFailures: "Recent failures",
      saNoFailures: "No recent publish or job failures recorded.",
      saDebugTitle: "Post debug export (PZ-068)",
      saDebugHint: "Exports a secret-redacted JSON diagnostic bundle (tokens and keys stripped server-side).",
      saDebugPostId: "Server Post ID",
      saDebugFetch: "Export debug JSON",
      saDebugDownload: "Download JSON",
      saDebugCopy: "Copy JSON",
      saAnnCreateTitle: "Publish system announcement",
      saAnnTitle: "Announcement title",
      saAnnMessage: "Announcement message",
      saAnnSeverity: "Severity",
      saAnnDismissible: "Allow users to dismiss banner",
      saAnnPublish: "Publish announcement",
      saAnnDelete: "Delete",
      headerInboxLabel: "Server notifications and digest preferences",
      headerLocaleLabel: "Switch language and time format",
    },
    ur: {
      navGroupWork: "روزمرہ کام",
      navGroupAudience: "بات چیت",
      navGroupGrowth: "ترقی",
      navGroupWorkspace: "ورک اسپیس",
      navDashboard: "جائزہ",
      navComposer: "نئی پوسٹ",
      navQueue: "قطار",
      navCalendar: "کیلنڈر",
      navLibrary: "لائبریری",
      navContacts: "روابط",
      navOutreach: "آؤٹ ریچ",
      navWhatsapp: "واٹس ایپ",
      navAnalytics: "تجزیات",
      navCompetitors: "حریف",
      navCampaigns: "مہمات اور AI",
      navSites: "سائٹس اور فنلز",
      navAccounts: "اکاؤنٹس",
      navTeam: "ٹیم",
      navSettings: "ترتیبات",
      navMore: "مزید",
      searchWorkspace: "ورک اسپیس تلاش کریں",
      searchShort: "تلاش",
      newPost: "نئی پوسٹ",
      nextInQueue: "قطار میں اگلی پوسٹس",
      postStatus: "پوسٹ کی حالت",
      followUpsDue: "واجب الادا فالو اپس",
      followersByPlatform: "پلیٹ فارم کے مطابق فالوورز",
      settingsTitle: "ترتیبات",
      settingsSub: "سائن ان، شیڈولنگ اور ذاتی ڈیٹا کا انتظام کریں",
      accountAndSync: "اکاؤنٹ اور سنک",
      dataBackup: "ڈیٹا بیک اپ",
      useLocalPlanner: "مقامی پلانر استعمال کریں",
      signInOrCreate: "سائن ان کریں یا اکاؤنٹ بنائیں",
      i18nTitle: "زبان، RTL لے آؤٹ اور وقت کا فارمیٹ",
      i18nSub: "انٹرفیس کی زبان، خودکار LTR/RTL سمت، اور 12 یا 24 گھنٹے کی گھڑی منتخب کریں۔ یہ غیر خفیہ مقامی ترجیحات میں محفوظ ہوتا ہے۔",
      languageLabel: "انٹرفیس کی زبان",
      directionLabel: "لے آؤٹ کی سمت",
      directionLtr: "بائیں سے دائیں (LTR)",
      directionRtl: "دائیں سے بائیں (RTL)",
      timeFormatLabel: "وقت کا فارمیٹ",
      time12h: "12 گھنٹے (AM/PM)",
      time24h: "24 گھنٹے (00:00–23:59)",
      clockPreviewLabel: "وقت کا نمونہ",
      resetEnglish: "انگریزی پر واپس کریں",
      notifTitle: "اطلاعات اور ای میل ڈائجسٹ",
      notifSub: "سرور اطلاعات، فعال سسٹم اعلانات، اور ای میل ڈائجسٹ کی ترجیحات کا انتظام کریں۔",
      openInboxDrawer: "اطلاعات کا دراز کھولیں",
      refreshBtn: "تازہ کریں",
      markAllRead: "سب پڑھا ہوا نشان لگائیں",
      markRead: "پڑھا ہوا",
      unreadBadge: "نہ پڑھی ہوئی",
      allTab: "ان باکس",
      announcementsTab: "اعلانات",
      digestTab: "ڈائجسٹ ترجیحات",
      unreadOnlyFilter: "صرف نہ پڑھی ہوئی",
      noNotifications: "دکھانے کے لیے کوئی اطلاع نہیں۔",
      noAnnouncements: "کوئی فعال سسٹم اعلان نہیں ہے۔",
      signInForServerNotifs: "سرور اطلاعات، ای میل ڈائجسٹ اور اعلانات کو سنک کرنے کے لیے ورک اسپیس سرور میں سائن ان کریں۔",
      digestFreqLabel: "ای میل ڈائجسٹ کی تعدد",
      freqInstant: "فوری",
      freqDaily: "روزانہ",
      freqWeekly: "ہفتہ وار",
      freqOff: "بند",
      inAppEnabled: "ایپ کے اندر اطلاعات فعال کریں",
      emailEnabled: "ای میل اطلاعات فعال کریں",
      eventTriggersLabel: "اطلاع کے واقعات",
      evtPostPublished: "پوسٹ شائع ہونے کی رسید",
      evtPostFailed: "پوسٹ ناکامی یا تصدیقی توقف",
      evtApprovalRequested: "منظوری کی درخواست",
      evtAgentTrustAlert: "ایجنٹ ٹرسٹ یا منسوخی کا انتباہ",
      evtWorkspaceInvited: "ورک اسپیس کی دعوت",
      quietStartLabel: "خاموش اوقات کا آغاز (HH:MM)",
      quietEndLabel: "خاموش اوقات کا اختتام (HH:MM)",
      timezoneLabel: "ڈائجسٹ ٹائم زون (IANA)",
      savePrefs: "ترجیحات محفوظ کریں",
      prefsSaved: "اطلاعات کی ترجیحات محفوظ ہو گئیں۔",
      prefsSavedLocal: "مقامی طور پر محفوظ ہو گئیں (سرور سے سنک کرنے کے لیے سائن ان کریں)۔",
      dismiss: "بند کریں",
      close: "بند کریں",
      wlTitle: "وائٹ لیبل برانڈنگ اور ایمبیڈ",
      wlSub: "اصل OmniSocial برانڈ فائلوں کو بدلے بغیر اپنے ورک اسپیس کی برانڈنگ اور ایمبیڈ ٹوکن ترتیب دیں۔",
      wlBrandName: "ورک اسپیس برانڈ کا نام",
      wlSupportUrl: "سپورٹ لنک (HTTPS)",
      wlCustomDomain: "کسٹم ڈومین",
      wlLogoUrl: "لوگو لنک (HTTPS)",
      wlAccentColor: "ایکسٹنٹ رنگ (Hex)",
      wlOrigins: "اجازت یافتہ ایمبیڈ اوریجنز (کاما سے جدا)",
      wlHidePoweredBy: "ایمبیڈ میں Powered by فوٹر چھپائیں",
      wlSave: "برانڈنگ محفوظ کریں",
      wlSaved: "برانڈنگ محفوظ ہو گئی۔",
      wlFrozenNote: "اصل brand/* فائلیں محفوظ اور غیر تبدیل شدہ رہتی ہیں۔",
      wlEmbedTitle: "ہیڈلیس ایمبیڈ ٹوکن بنائیں",
      wlEmbedDisabled: "اس سرور پر ہیڈلیس ایمبیڈ غیر فعال ہے (OMNI_ENTERPRISE_EMBED=1 مقرر کریں)۔",
      wlEmbedOrigin: "ہدف ایمبیڈ اوریجن",
      wlEmbedExtUser: "بیرونی صارف ID (اختیاری)",
      wlEmbedTtl: "ٹوکن کی مدت (سیکنڈ)",
      wlMintToken: "ایمبیڈ ٹوکن بنائیں",
      wlTokenNotice: "ایک بار دکھایا جانے والا ایمبیڈ ٹوکن (صرف میموری میں — ابھی کاپی کریں):",
      wlCopyToken: "ٹوکن کاپی کریں",
      saTitle: "سپر ایڈمن آپریشنز اور تشخیص",
      saSub: "صرف مجاز سپر ایڈمن اکاؤنٹس کے لیے۔ سرور کی صحت دیکھیں، محفوظ ڈیبگ JSON برآمد کریں، اور سسٹم اعلانات شائع کریں۔",
      saLoadHealth: "صحت کا جائزہ تازہ کریں",
      saUsers: "صارفین",
      saWorkspaces: "ورک اسپیسز",
      saPosts: "پوسٹس",
      saConnections: "کنکشنز",
      saDeadLetters: "ناکام قطار",
      saActiveAnn: "فعال اعلانات",
      saRecentFailures: "حالیہ ناکامیاں",
      saNoFailures: "کوئی حالیہ ناکامی ریکارڈ نہیں۔",
      saDebugTitle: "پوسٹ ڈیبگ برآمد (PZ-068)",
      saDebugHint: "خفیہ ٹوکنز کے بغیر محفوظ تشخیصی JSON برآمد کریں۔",
      saDebugPostId: "سرور پوسٹ ID",
      saDebugFetch: "ڈیبگ JSON حاصل کریں",
      saDebugDownload: "JSON ڈاؤن لوڈ کریں",
      saDebugCopy: "JSON کاپی کریں",
      saAnnCreateTitle: "سسٹم اعلان شائع کریں",
      saAnnTitle: "اعلان کا عنوان",
      saAnnMessage: "اعلان کا پیغام",
      saAnnSeverity: "شدت",
      saAnnDismissible: "صارفین کو بینر بند کرنے کی اجازت دیں",
      saAnnPublish: "اعلان شائع کریں",
      saAnnDelete: "حذف کریں",
      headerInboxLabel: "سرور اطلاعات اور ڈائجسٹ ترجیحات",
      headerLocaleLabel: "زبان اور وقت کا فارمیٹ تبدیل کریں",
    },
    ar: {
      navGroupWork: "العمل اليومي",
      navGroupAudience: "المحادثات",
      navGroupGrowth: "النمو",
      navGroupWorkspace: "مساحة العمل",
      navDashboard: "نظرة عامة",
      navComposer: "إنشاء منشور",
      navQueue: "قائمة الانتظار",
      navCalendar: "التقويم",
      navLibrary: "المكتبة",
      navContacts: "جهات الاتصال",
      navOutreach: "التواصل",
      navWhatsapp: "واتساب",
      navAnalytics: "التحليلات",
      navCompetitors: "المنافسون",
      navCampaigns: "الحملات والذكاء الاصطناعي",
      navSites: "المواقع والمسارات",
      navAccounts: "الحسابات",
      navTeam: "الفريق",
      navSettings: "الإعدادات",
      navMore: "المزيد",
      searchWorkspace: "ابحث في مساحة العمل",
      searchShort: "بحث",
      newPost: "منشور جديد",
      nextInQueue: "التالي في قائمة الانتظار",
      postStatus: "حالة المنشورات",
      followUpsDue: "متابعات مستحقة",
      followersByPlatform: "المتابعون حسب المنصة",
      settingsTitle: "الإعدادات",
      settingsSub: "إدارة تسجيل الدخول والجدولة والبيانات الشخصية",
      accountAndSync: "الحساب والمزامنة",
      dataBackup: "النسخ الاحتياطي للبيانات",
      useLocalPlanner: "استخدام المخطط المحلي",
      signInOrCreate: "تسجيل الدخول أو إنشاء حساب",
      i18nTitle: "اللغة واتجاه RTL وتنسيق الوقت",
      i18nSub: "بدّل لغة الواجهة واتجاه التخطيط التلقائي وتنسيق الساعة 12 أو 24 ساعة. يُحفظ محلياً في تفضيلات الواجهة غير السرية.",
      languageLabel: "لغة الواجهة",
      directionLabel: "اتجاه التخطيط",
      directionLtr: "من اليسار إلى اليمين (LTR)",
      directionRtl: "من اليمين إلى اليسار (RTL)",
      timeFormatLabel: "تنسيق الوقت",
      time12h: "12 ساعة (ص/م)",
      time24h: "24 ساعة (00:00–23:59)",
      clockPreviewLabel: "معاينة الوقت",
      resetEnglish: "إعادة إلى الإنجليزية",
      notifTitle: "الإشعارات وملخص البريد الإلكتروني",
      notifSub: "إدارة إشعارات الخادم وإعلانات النظام النشطة وتكرار ملخص البريد الإلكتروني.",
      openInboxDrawer: "فتح درج الإشعارات",
      refreshBtn: "تحديث",
      markAllRead: "تحديد الكل كمقروء",
      markRead: "تحديد كمقروء",
      unreadBadge: "غير مقروء",
      allTab: "الوارد",
      announcementsTab: "الإعلانات",
      digestTab: "تفضيلات الملخص",
      unreadOnlyFilter: "غير المقروءة فقط",
      noNotifications: "لا توجد إشعارات لعرضها.",
      noAnnouncements: "لا توجد إعلانات نظام نشطة.",
      signInForServerNotifs: "سجّل الدخول إلى خادم مساحة العمل لمزامنة الإشعارات وملخصات البريد والإعلانات.",
      digestFreqLabel: "تكرار ملخص البريد الإلكتروني",
      freqInstant: "فوري",
      freqDaily: "ملخص يومي",
      freqWeekly: "ملخص أسبوعي",
      freqOff: "إيقاف",
      inAppEnabled: "تفعيل الإشعارات داخل التطبيق",
      emailEnabled: "تفعيل إشعارات البريد الإلكتروني",
      eventTriggersLabel: "أحداث الإشعارات",
      evtPostPublished: "إيصال نشر المنشور",
      evtPostFailed: "فشل النشر أو تعليق التحقق",
      evtApprovalRequested: "طلب موافقة الفريق أو العميل",
      evtAgentTrustAlert: "تنبيه ثقة أو إلغاء وكيل Ed25519",
      evtWorkspaceInvited: "دعوة لمساحة العمل",
      quietStartLabel: "بداية ساعات الهدوء (HH:MM)",
      quietEndLabel: "نهاية ساعات الهدوء (HH:MM)",
      timezoneLabel: "المنطقة الزمنية للملخص (IANA)",
      savePrefs: "حفظ التفضيلات",
      prefsSaved: "تم حفظ تفضيلات الإشعارات.",
      prefsSavedLocal: "تم الحفظ محلياً (سجّل الدخول للمزامنة مع الخادم).",
      dismiss: "إغلاق",
      close: "إغلاق",
      wlTitle: "العلامة البيضاء والتضمين بدون واجهة",
      wlSub: "اضبط هوية مساحة العمل المستضافة ذاتياً ورموز التضمين دون تعديل ملفات brand/* المجمدة.",
      wlBrandName: "اسم علامة مساحة العمل",
      wlSupportUrl: "رابط الدعم (HTTPS)",
      wlCustomDomain: "النطاق المخصص",
      wlLogoUrl: "رابط الشعار (HTTPS)",
      wlAccentColor: "لون التمييز (Hex)",
      wlOrigins: "نطاقات التضمين المسموح بها (مفصولة بفاصلة)",
      wlHidePoweredBy: "إخفاء تذييل Powered by في التضمين",
      wlSave: "حفظ العلامة التجارية",
      wlSaved: "تم حفظ إعدادات العلامة التجارية.",
      wlFrozenNote: "ملفات brand/* الأصلية تبقى سليمة دون أي تعديل.",
      wlEmbedTitle: "إصدار رمز تضمين",
      wlEmbedDisabled: "التضمين معطل على هذا الخادم (عيّن OMNI_ENTERPRISE_EMBED=1 لتفعيله).",
      wlEmbedOrigin: "أصل التضمين المستهدف",
      wlEmbedExtUser: "معرّف المستخدم الخارجي (اختياري)",
      wlEmbedTtl: "مدة الصلاحية (بالثواني)",
      wlMintToken: "إصدار رمز التضمين",
      wlTokenNotice: "رمز تضمين لمرة واحدة (في الذاكرة فقط — انسخه الآن):",
      wlCopyToken: "نسخ الرمز",
      saTitle: "عمليات وتشخيص المشرف العام",
      saSub: "متاح فقط لحسابات OMNI_SUPERADMIN_EMAILS. افحص صحة الخادم، صدّر بيانات تشخيص المنشورات المنقحة، وأدر إعلانات النظام.",
      saLoadHealth: "تحديث نظرة الصحة",
      saUsers: "المستخدمون",
      saWorkspaces: "مساحات العمل",
      saPosts: "المنشورات",
      saConnections: "الاتصالات",
      saDeadLetters: "المهام الفاشلة",
      saActiveAnn: "الإعلانات النشطة",
      saRecentFailures: "الأعطال الأخيرة",
      saNoFailures: "لا توجد أعطال مسجلة مؤخراً.",
      saDebugTitle: "تصدير تشخيص المنشور (PZ-068)",
      saDebugHint: "يصدّر حزمة JSON منقحة من جميع المفاتيح والرموز السرية.",
      saDebugPostId: "معرّف المنشور على الخادم",
      saDebugFetch: "جلب JSON التشخيص",
      saDebugDownload: "تنزيل JSON",
      saDebugCopy: "نسخ JSON",
      saAnnCreateTitle: "نشر إعلان نظام",
      saAnnTitle: "عنوان الإعلان",
      saAnnMessage: "رسالة الإعلان",
      saAnnSeverity: "مستوى الأهمية",
      saAnnDismissible: "السماح للمستخدمين بإغلاق الشريط",
      saAnnPublish: "نشر الإعلان",
      saAnnDelete: "حذف",
      headerInboxLabel: "إشعارات الخادم وتفضيلات الملخص",
      headerLocaleLabel: "تبديل اللغة وتنسيق الوقت",
    },
    es: {
      navGroupWork: "Trabajo diario",
      navGroupAudience: "Conversaciones",
      navGroupGrowth: "Crecimiento",
      navGroupWorkspace: "Espacio de trabajo",
      navDashboard: "Resumen",
      navComposer: "Redactar",
      navQueue: "Cola",
      navCalendar: "Calendario",
      navLibrary: "Biblioteca",
      navContacts: "Contactos",
      navOutreach: "Prospección",
      navWhatsapp: "WhatsApp",
      navAnalytics: "Analíticas",
      navCompetitors: "Competidores",
      navCampaigns: "Campañas e IA",
      navSites: "Sitios y embudos",
      navAccounts: "Cuentas",
      navTeam: "Equipo",
      navSettings: "Ajustes",
      navMore: "Más",
      searchWorkspace: "Buscar en el espacio",
      searchShort: "Buscar",
      newPost: "Nueva publicación",
      nextInQueue: "Siguiente en tu cola",
      postStatus: "Estado de publicaciones",
      followUpsDue: "Seguimientos pendientes",
      followersByPlatform: "Seguidores por plataforma",
      settingsTitle: "Ajustes",
      settingsSub: "Gestiona sesión, horarios y datos personales",
      accountAndSync: "Cuenta y sincronización",
      dataBackup: "Copia de seguridad",
      useLocalPlanner: "Usar planificador local",
      signInOrCreate: "Iniciar sesión o crear cuenta",
      i18nTitle: "Idioma, dirección RTL y formato de hora",
      i18nSub: "Cambia el idioma de la interfaz, la dirección automática LTR/RTL y el reloj de 12 h o 24 h.",
      languageLabel: "Idioma de interfaz",
      directionLabel: "Dirección de diseño",
      directionLtr: "Izquierda a derecha (LTR)",
      directionRtl: "Derecha a izquierda (RTL)",
      timeFormatLabel: "Formato de hora",
      time12h: "12 horas (AM/PM)",
      time24h: "24 horas (00:00–23:59)",
      clockPreviewLabel: "Ejemplo de hora",
      resetEnglish: "Restablecer a inglés",
      notifTitle: "Notificaciones y resumen por correo",
      notifSub: "Consulta alertas del servidor, anuncios activos y frecuencia de resúmenes por correo.",
      openInboxDrawer: "Abrir panel de notificaciones",
      refreshBtn: "Actualizar",
      markAllRead: "Marcar todo leído",
      markRead: "Marcar leído",
      unreadBadge: "sin leer",
      allTab: "Bandeja",
      announcementsTab: "Anuncios",
      digestTab: "Resumen correo",
      unreadOnlyFilter: "Solo sin leer",
      noNotifications: "No hay notificaciones para mostrar.",
      noAnnouncements: "No hay anuncios activos del sistema.",
      signInForServerNotifs: "Inicia sesión en tu servidor para sincronizar notificaciones, resúmenes y anuncios.",
      digestFreqLabel: "Frecuencia del resumen por correo",
      freqInstant: "Inmediato",
      freqDaily: "Resumen diario",
      freqWeekly: "Resumen semanal",
      freqOff: "Desactivado",
      inAppEnabled: "Notificaciones en la app activas",
      emailEnabled: "Notificaciones por correo activas",
      eventTriggersLabel: "Eventos de notificación",
      evtPostPublished: "Recibo de publicación",
      evtPostFailed: "Fallo de publicación o retención",
      evtApprovalRequested: "Solicitud de aprobación HITL / cliente",
      evtAgentTrustAlert: "Alerta de confianza o revocación Ed25519",
      evtWorkspaceInvited: "Invitación a espacio de trabajo",
      quietStartLabel: "Inicio horas silenciosas (HH:MM)",
      quietEndLabel: "Fin horas silenciosas (HH:MM)",
      timezoneLabel: "Zona horaria del resumen (IANA)",
      savePrefs: "Guardar preferencias",
      prefsSaved: "Preferencias de notificaciones guardadas.",
      prefsSavedLocal: "Guardado localmente (inicia sesión para sincronizar).",
      dismiss: "Descartar",
      close: "Cerrar",
      wlTitle: "Marca blanca e incrustación sin interfaz",
      wlSub: "Configura la marca del espacio autoalojado y tokens de incrustación sin tocar los archivos brand/* congelados.",
      wlBrandName: "Nombre de marca",
      wlSupportUrl: "URL de soporte (HTTPS)",
      wlCustomDomain: "Dominio personalizado",
      wlLogoUrl: "URL del logotipo (HTTPS)",
      wlAccentColor: "Color de acento (Hex)",
      wlOrigins: "Orígenes permitidos (URLs HTTPS separadas por comas)",
      wlHidePoweredBy: "Ocultar 'Powered by OmniSocial' en incrustaciones",
      wlSave: "Guardar marca",
      wlSaved: "Configuración de marca guardada.",
      wlFrozenNote: "Los recursos brand/* originales permanecen intactos.",
      wlEmbedTitle: "Emitir token de incrustación",
      wlEmbedDisabled: "La incrustación está desactivada en este servidor (define OMNI_ENTERPRISE_EMBED=1).",
      wlEmbedOrigin: "Origen de destino",
      wlEmbedExtUser: "ID de usuario externo (opcional)",
      wlEmbedTtl: "TTL del token (segundos)",
      wlMintToken: "Generar token",
      wlTokenNotice: "Token único (solo en memoria — cópialo ahora):",
      wlCopyToken: "Copiar token",
      saTitle: "Operaciones y diagnóstico SuperAdmin",
      saSub: "Visible solo para cuentas en OMNI_SUPERADMIN_EMAILS. Revisa la salud del sistema, exporta depuración segura y gestiona anuncios.",
      saLoadHealth: "Actualizar estado",
      saUsers: "Usuarios",
      saWorkspaces: "Espacios",
      saPosts: "Publicaciones",
      saConnections: "Conexiones",
      saDeadLetters: "Cola muerta",
      saActiveAnn: "Anuncios activos",
      saRecentFailures: "Fallos recientes",
      saNoFailures: "Sin fallos recientes registrados.",
      saDebugTitle: "Exportar depuración de publicación (PZ-068)",
      saDebugHint: "Exporta un paquete JSON con secretos y tokens redactados en servidor.",
      saDebugPostId: "ID de publicación en servidor",
      saDebugFetch: "Exportar JSON",
      saDebugDownload: "Descargar JSON",
      saDebugCopy: "Copiar JSON",
      saAnnCreateTitle: "Publicar anuncio del sistema",
      saAnnTitle: "Título del anuncio",
      saAnnMessage: "Mensaje del anuncio",
      saAnnSeverity: "Severidad",
      saAnnDismissible: "Permitir cerrar el aviso",
      saAnnPublish: "Publicar anuncio",
      saAnnDelete: "Eliminar",
      headerInboxLabel: "Notificaciones del servidor y resumen",
      headerLocaleLabel: "Cambiar idioma y formato de hora",
    },
    fr: {
      navGroupWork: "Travail quotidien",
      navGroupAudience: "Conversations",
      navGroupGrowth: "Croissance",
      navGroupWorkspace: "Espace de travail",
      navDashboard: "Vue d'ensemble",
      navComposer: "Rédiger",
      navQueue: "File d'attente",
      navCalendar: "Calendrier",
      navLibrary: "Bibliothèque",
      navContacts: "Contacts",
      navOutreach: "Prospection",
      navWhatsapp: "WhatsApp",
      navAnalytics: "Analytique",
      navCompetitors: "Concurrents",
      navCampaigns: "Campagnes et IA",
      navSites: "Sites et tunnels",
      navAccounts: "Comptes",
      navTeam: "Équipe",
      navSettings: "Paramètres",
      navMore: "Plus",
      searchWorkspace: "Rechercher dans l'espace",
      searchShort: "Rechercher",
      newPost: "Nouvelle publication",
      nextInQueue: "Prochaines dans la file",
      postStatus: "Statut des publications",
      followUpsDue: "Relances à faire",
      followersByPlatform: "Abonnés par plateforme",
      settingsTitle: "Paramètres",
      settingsSub: "Gérer la connexion, la planification et vos données",
      accountAndSync: "Compte et synchronisation",
      dataBackup: "Sauvegarde des données",
      useLocalPlanner: "Utiliser le planificateur local",
      signInOrCreate: "Se connecter ou créer un compte",
      i18nTitle: "Langue, direction RTL et format d'heure",
      i18nSub: "Changez la langue de l'interface, la direction LTR/RTL automatique et le format 12 h ou 24 h.",
      languageLabel: "Langue de l'interface",
      directionLabel: "Direction de mise en page",
      directionLtr: "Gauche à droite (LTR)",
      directionRtl: "Droite à gauche (RTL)",
      timeFormatLabel: "Format d'heure",
      time12h: "12 heures (AM/PM)",
      time24h: "24 heures (00:00–23:59)",
      clockPreviewLabel: "Aperçu de l'heure",
      resetEnglish: "Revenir à l'anglais",
      notifTitle: "Notifications et résumé par e-mail",
      notifSub: "Consultez les notifications serveur, les annonces actives et la fréquence des résumés par e-mail.",
      openInboxDrawer: "Ouvrir les notifications",
      refreshBtn: "Actualiser",
      markAllRead: "Tout marquer comme lu",
      markRead: "Marquer lu",
      unreadBadge: "non lu(s)",
      allTab: "Boîte",
      announcementsTab: "Annonces",
      digestTab: "Résumé e-mail",
      unreadOnlyFilter: "Non lus uniquement",
      noNotifications: "Aucune notification à afficher.",
      noAnnouncements: "Aucune annonce système active.",
      signInForServerNotifs: "Connectez-vous à votre serveur pour synchroniser les notifications et résumés.",
      digestFreqLabel: "Fréquence du résumé par e-mail",
      freqInstant: "Instantané",
      freqDaily: "Résumé quotidien",
      freqWeekly: "Résumé hebdomadaire",
      freqOff: "Désactivé",
      inAppEnabled: "Notifications intégrées activées",
      emailEnabled: "Notifications par e-mail activées",
      eventTriggersLabel: "Déclencheurs de notification",
      evtPostPublished: "Confirmation de publication",
      evtPostFailed: "Échec de publication ou vérification requise",
      evtApprovalRequested: "Demande d'approbation HITL / client",
      evtAgentTrustAlert: "Alerte de confiance ou révocation Ed25519",
      evtWorkspaceInvited: "Invitation à un espace de travail",
      quietStartLabel: "Début heures calmes (HH:MM)",
      quietEndLabel: "Fin heures calmes (HH:MM)",
      timezoneLabel: "Fuseau horaire du résumé (IANA)",
      savePrefs: "Enregistrer les préférences",
      prefsSaved: "Préférences enregistrées.",
      prefsSavedLocal: "Enregistré localement (connectez-vous pour synchroniser).",
      dismiss: "Fermer",
      close: "Fermer",
      wlTitle: "Marque blanche et intégration headless",
      wlSub: "Configurez l'image de marque auto-hébergée et les jetons d'intégration sans toucher aux fichiers brand/*.",
      wlBrandName: "Nom de marque",
      wlSupportUrl: "URL d'assistance (HTTPS)",
      wlCustomDomain: "Domaine personnalisé",
      wlLogoUrl: "URL du logo (HTTPS)",
      wlAccentColor: "Couleur d'accent (Hex)",
      wlOrigins: "Origines autorisées (URLs HTTPS séparées par des virgules)",
      wlHidePoweredBy: "Masquer 'Powered by OmniSocial' dans les intégrations",
      wlSave: "Enregistrer la marque",
      wlSaved: "Paramètres de marque enregistrés.",
      wlFrozenNote: "Les fichiers brand/* figés restent intacts.",
      wlEmbedTitle: "Émettre un jeton d'intégration",
      wlEmbedDisabled: "L'intégration headless est désactivée sur ce serveur (définissez OMNI_ENTERPRISE_EMBED=1).",
      wlEmbedOrigin: "Origine cible",
      wlEmbedExtUser: "ID utilisateur externe (optionnel)",
      wlEmbedTtl: "Durée de vie (secondes)",
      wlMintToken: "Générer le jeton",
      wlTokenNotice: "Jeton unique (en mémoire uniquement — copiez-le maintenant) :",
      wlCopyToken: "Copier le jeton",
      saTitle: "Opérations et diagnostics SuperAdmin",
      saSub: "Visible uniquement pour OMNI_SUPERADMIN_EMAILS. Inspectez l'état du serveur, exportez les diagnostics expurgés et gérez les annonces.",
      saLoadHealth: "Actualiser l'état",
      saUsers: "Utilisateurs",
      saWorkspaces: "Espaces",
      saPosts: "Publications",
      saConnections: "Connexions",
      saDeadLetters: "Lettres mortes",
      saActiveAnn: "Annonces actives",
      saRecentFailures: "Échecs récents",
      saNoFailures: "Aucun échec récent enregistré.",
      saDebugTitle: "Export de débogage de publication (PZ-068)",
      saDebugHint: "Exporte un JSON expurgé de tout secret ou jeton côté serveur.",
      saDebugPostId: "ID de publication serveur",
      saDebugFetch: "Exporter JSON",
      saDebugDownload: "Télécharger JSON",
      saDebugCopy: "Copier JSON",
      saAnnCreateTitle: "Publier une annonce système",
      saAnnTitle: "Titre de l'annonce",
      saAnnMessage: "Message de l'annonce",
      saAnnSeverity: "Gravité",
      saAnnDismissible: "Autoriser la fermeture de la bannière",
      saAnnPublish: "Publier l'annonce",
      saAnnDelete: "Supprimer",
      headerInboxLabel: "Notifications serveur et résumé",
      headerLocaleLabel: "Changer la langue et l'heure",
    },
    de: {
      navGroupWork: "Tägliche Arbeit",
      navGroupAudience: "Gespräche",
      navGroupGrowth: "Wachstum",
      navGroupWorkspace: "Arbeitsbereich",
      navDashboard: "Übersicht",
      navComposer: "Verfassen",
      navQueue: "Warteschlange",
      navCalendar: "Kalender",
      navLibrary: "Bibliothek",
      navContacts: "Kontakte",
      navOutreach: "Outreach",
      navWhatsapp: "WhatsApp",
      navAnalytics: "Analysen",
      navCompetitors: "Wettbewerber",
      navCampaigns: "Kampagnen & KI",
      navSites: "Seiten & Funnels",
      navAccounts: "Konten",
      navTeam: "Team",
      navSettings: "Einstellungen",
      navMore: "Mehr",
      searchWorkspace: "Arbeitsbereich durchsuchen",
      searchShort: "Suche",
      newPost: "Neuer Beitrag",
      nextInQueue: "Als Nächstes in der Warteschlange",
      postStatus: "Beitragsstatus",
      followUpsDue: "Fällige Nachfassaktionen",
      followersByPlatform: "Follower nach Plattform",
      settingsTitle: "Einstellungen",
      settingsSub: "Anmeldung, Zeitpläne und persönliche Daten verwalten",
      accountAndSync: "Konto und Synchronisierung",
      dataBackup: "Datensicherung",
      useLocalPlanner: "Lokalen Planer nutzen",
      signInOrCreate: "Anmelden oder Konto erstellen",
      i18nTitle: "Sprache, RTL-Layout und Zeitformat",
      i18nSub: "Oberflächensprache, automatische LTR/RTL-Richtung sowie 12- oder 24-Stunden-Format umschalten.",
      languageLabel: "Oberflächensprache",
      directionLabel: "Layout-Richtung",
      directionLtr: "Links nach rechts (LTR)",
      directionRtl: "Rechts nach links (RTL)",
      timeFormatLabel: "Zeitformat",
      time12h: "12-Stunden (AM/PM)",
      time24h: "24-Stunden (00:00–23:59)",
      clockPreviewLabel: "Formatvorschau",
      resetEnglish: "Auf Englisch zurücksetzen",
      notifTitle: "Benachrichtigungen & E-Mail-Digest",
      notifSub: "Server-Benachrichtigungen, Systemmeldungen und E-Mail-Zusammenfassungen verwalten.",
      openInboxDrawer: "Benachrichtigungen öffnen",
      refreshBtn: "Aktualisieren",
      markAllRead: "Alle als gelesen markieren",
      markRead: "Gelesen",
      unreadBadge: "ungelesen",
      allTab: "Posteingang",
      announcementsTab: "Meldungen",
      digestTab: "Digest-Einstellungen",
      unreadOnlyFilter: "Nur ungelesene",
      noNotifications: "Keine Benachrichtigungen vorhanden.",
      noAnnouncements: "Keine aktiven Systemmeldungen.",
      signInForServerNotifs: "Melde dich am Workspace-Server an, um Benachrichtigungen, E-Mail-Digests und Meldungen zu synchronisieren.",
      digestFreqLabel: "E-Mail-Digest-Intervall",
      freqInstant: "Sofort",
      freqDaily: "Täglich",
      freqWeekly: "Wöchentlich",
      freqOff: "Aus",
      inAppEnabled: "In-App-Benachrichtigungen aktiv",
      emailEnabled: "E-Mail-Benachrichtigungen aktiv",
      eventTriggersLabel: "Benachrichtigungs-Ereignisse",
      evtPostPublished: "Veröffentlichungsbestätigung",
      evtPostFailed: "Veröffentlichungsfehler oder Prüf-Sperre",
      evtApprovalRequested: "HITL- / Kundenfreigabe angefordert",
      evtAgentTrustAlert: "Ed25519 Agent-Vertrauens- oder Widerrufswarnung",
      evtWorkspaceInvited: "Workspace-Einladung erhalten",
      quietStartLabel: "Ruhezeit Beginn (HH:MM)",
      quietEndLabel: "Ruhezeit Ende (HH:MM)",
      timezoneLabel: "Digest-Zeitzone (IANA)",
      savePrefs: "Einstellungen speichern",
      prefsSaved: "Benachrichtigungseinstellungen gespeichert.",
      prefsSavedLocal: "Lokal gespeichert (zum Synchronisieren anmelden).",
      dismiss: "Schließen",
      close: "Schließen",
      wlTitle: "White-Label-Branding & Headless-Embed",
      wlSub: "Self-Hosted-Branding und optionale Embed-Tokens konfigurieren, ohne eingefrorene brand/*-Dateien zu verändern.",
      wlBrandName: "Workspace-Markenname",
      wlSupportUrl: "Support-URL (HTTPS)",
      wlCustomDomain: "Eigene Domain",
      wlLogoUrl: "Mandanten-Logo-URL (HTTPS)",
      wlAccentColor: "Akzentfarbe (Hex)",
      wlOrigins: "Erlaubte Embed-Origins (kommagetrennte HTTPS-URLs)",
      wlHidePoweredBy: "'Powered by OmniSocial' in Embeds ausblenden",
      wlSave: "Branding speichern",
      wlSaved: "Branding gespeichert.",
      wlFrozenNote: "Eingefrorene brand/*-Assets im Repository bleiben unverändert.",
      wlEmbedTitle: "Headless-Embed-Token erstellen",
      wlEmbedDisabled: "Headless-Embed ist auf diesem Server deaktiviert (OMNI_ENTERPRISE_EMBED=1 setzen).",
      wlEmbedOrigin: "Ziel-Origin",
      wlEmbedExtUser: "Externe Benutzer-ID (optional)",
      wlEmbedTtl: "Token-TTL (Sekunden)",
      wlMintToken: "Embed-Token erstellen",
      wlTokenNotice: "Einmaliges Embed-Token (nur im Arbeitsspeicher — jetzt kopieren):",
      wlCopyToken: "Token kopieren",
      saTitle: "SuperAdmin-Betrieb & Diagnose",
      saSub: "Nur sichtbar für konfigurierte OMNI_SUPERADMIN_EMAILS. Systemzustand prüfen, bereinigte Post-Debug-Daten exportieren und Systemmeldungen verwalten.",
      saLoadHealth: "Status aktualisieren",
      saUsers: "Benutzer",
      saWorkspaces: "Workspaces",
      saPosts: "Beiträge",
      saConnections: "Verbindungen",
      saDeadLetters: "Dead-Letters",
      saActiveAnn: "Aktive Meldungen",
      saRecentFailures: "Letzte Fehler",
      saNoFailures: "Keine aktuellen Fehler protokolliert.",
      saDebugTitle: "Post-Debug-Export (PZ-068)",
      saDebugHint: "Exportiert ein serverseitig von Geheimnissen bereinigtes Diagnose-JSON.",
      saDebugPostId: "Server-Post-ID",
      saDebugFetch: "Debug-JSON exportieren",
      saDebugDownload: "JSON herunterladen",
      saDebugCopy: "JSON kopieren",
      saAnnCreateTitle: "Systemmeldung veröffentlichen",
      saAnnTitle: "Titel der Meldung",
      saAnnMessage: "Nachrichtentext",
      saAnnSeverity: "Schweregrad",
      saAnnDismissible: "Benutzern das Ausblenden erlauben",
      saAnnPublish: "Meldung veröffentlichen",
      saAnnDelete: "Löschen",
      headerInboxLabel: "Server-Benachrichtigungen und Digest",
      headerLocaleLabel: "Sprache und Zeitformat wechseln",
    },
  });

  // Live DOM bindings for core index.html workspace chrome (original English preserved in WeakMap)
  const DOM_BINDINGS = Object.freeze([
    { selector: "#nav-group-work", key: "navGroupWork" },
    { selector: "#nav-group-audience", key: "navGroupAudience" },
    { selector: "#nav-group-growth", key: "navGroupGrowth" },
    { selector: "#nav-group-workspace", key: "navGroupWorkspace" },
    { selector: '#nav button[data-s="dashboard"] .shell-nav-label', key: "navDashboard" },
    { selector: '#nav button[data-s="composer"] .shell-nav-label', key: "navComposer" },
    { selector: '#nav button[data-s="queue"] .shell-nav-label', key: "navQueue" },
    { selector: '#nav button[data-s="calendar"] .shell-nav-label', key: "navCalendar" },
    { selector: '#nav button[data-s="library"] .shell-nav-label', key: "navLibrary" },
    { selector: '#nav button[data-s="contacts"] .shell-nav-label', key: "navContacts" },
    { selector: '#nav button[data-s="outreach"] .shell-nav-label', key: "navOutreach" },
    { selector: '#nav button[data-s="whatsapp"] .shell-nav-label', key: "navWhatsapp" },
    { selector: '#nav button[data-s="analytics"] .shell-nav-label', key: "navAnalytics" },
    { selector: '#nav button[data-s="competitors"] .shell-nav-label', key: "navCompetitors" },
    { selector: '#nav button[data-s="campaigns"] .shell-nav-label', key: "navCampaigns" },
    { selector: '#nav button[data-s="sites"] .shell-nav-label', key: "navSites" },
    { selector: '#nav button[data-s="accounts"] .shell-nav-label', key: "navAccounts" },
    { selector: '#nav button[data-s="team"] .shell-nav-label', key: "navTeam" },
    { selector: "#nav-settings .shell-nav-label", key: "navSettings" },
    { selector: '#bottomnav button[data-s="dashboard"] .shell-bottom-label', key: "navDashboard" },
    { selector: '#bottomnav button[data-s="composer"] .shell-bottom-label', key: "navComposer" },
    { selector: '#bottomnav button[data-s="queue"] .shell-bottom-label', key: "navQueue" },
    { selector: '#bottomnav button[data-s="calendar"] .shell-bottom-label', key: "navCalendar" },
    { selector: "#more-open .shell-bottom-label", key: "navMore" },
    { selector: "#cmd-open .shell-search-label", key: "searchWorkspace" },
    { selector: "#cmd-open .shell-search-short", key: "searchShort" },
    { selector: "#dash-title", key: "navDashboard" },
    { selector: "#overview-compose span", key: "newPost" },
    { selector: "#next-posts-title", key: "nextInQueue" },
    { selector: "#workspace-actions-title", key: "postStatus" },
    { selector: "#follow-up-title", key: "followUpsDue" },
    { selector: "#followers-title", key: "followersByPlatform" },
    { selector: "#s-composer .pagetitle", key: "navComposer" },
    { selector: "#s-queue .pagetitle", key: "navQueue" },
    { selector: "#s-calendar .pagetitle", key: "navCalendar" },
    { selector: "#s-library .pagetitle", key: "navLibrary" },
    { selector: "#s-accounts .pagetitle", key: "navAccounts" },
    { selector: "#s-team .pagetitle", key: "navTeam" },
    { selector: "#settings-title", key: "settingsTitle" },
    { selector: "#s-settings > .pagehead .sub", key: "settingsSub" },
    { selector: "#backend-anchor", key: "accountAndSync" },
    { selector: "#library-backup-title", key: "dataBackup" },
    { selector: "#entry-manual", key: "useLocalPlanner" },
    { selector: "#entry-start", key: "signInOrCreate" },
  ]);

  const originalDomText = new WeakMap();

  // Module runtime state (secrets strictly in memory; only non-secret UI prefs in localStorage)
  let booted = false;
  let currentLocale = "en";
  let currentTimeFormat = "12h"; // "12h" | "24h"
  let notifications = [];
  let unreadCount = 0;
  let notifPrefs = {
    digest_frequency: "daily",
    email_enabled: true,
    in_app_enabled: true,
    events: {
      "post.published": true,
      "post.failed": true,
      "approval.requested": true,
      "agent.trust_alert": true,
      "workspace.invited": true,
    },
    quiet_hours_start: "",
    quiet_hours_end: "",
    timezone: "Asia/Karachi",
  };
  let announcements = [];
  let unreadOnlyFilter = false;
  let drawerTab = "inbox"; // inbox | announcements | digest
  let activeDrawer = null;
  let activeDrawerOpener = null;

  // White-label & SuperAdmin capability state
  let tenantBranding = null;
  let embedEnabled = false;
  let isSuperAdmin = false;
  let saasBillingEnabled = false;
  let adminOverview = null;
  let adminAnnouncements = [];
  let lastDebugExport = null;

  // Strictly in-memory one-time headless embed JWT (NEVER written to browser storage)
  let pendingEmbedToken = null; // { token, workspace_id, origin, expires_at, scopes }

  function hooks() {
    return window.OmniAppHooks || null;
  }

  function isSignedIn() {
    return Boolean(hooks()?.getBackend?.()?.token);
  }

  function activeWorkspaceId() {
    return hooks()?.getWorkspaceId?.() || null;
  }

  function wsQuery(extra = {}) {
    const params = new URLSearchParams();
    const ws = activeWorkspaceId();
    if (ws) params.set("workspace_id", String(ws));
    for (const [k, v] of Object.entries(extra)) {
      if (v !== undefined && v !== null && String(v).trim() !== "") {
        params.set(k, String(v).trim());
      }
    }
    const qs = params.toString();
    return qs ? "?" + qs : "";
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null && text !== "") {
      node.textContent = String(text);
    }
    return node;
  }

  function cleanStr(v, max = 300) {
    return String(v == null ? "" : v).replace(CONTROL_RE, "").trim().slice(0, max);
  }

  function notify(msg) {
    hooks()?.toast?.(msg);
  }

  function safeReadStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      return raw;
    } catch {
      return fallback;
    }
  }

  function safeWriteStorage(key, val) {
    try {
      localStorage.setItem(key, String(val));
      return true;
    } catch {
      return false;
    }
  }

  function safeReadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed !== null && parsed !== undefined ? parsed : fallback;
    } catch {
      return fallback;
    }
  }

  function safeWriteJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
      return true;
    } catch {
      return false;
    }
  }

  function clearEphemeralSecrets() {
    pendingEmbedToken = null;
  }

  function copyText(text, btn, okMsg) {
    const done = () => {
      if (btn) {
        const orig = btn.dataset.origLabel || btn.textContent;
        btn.dataset.origLabel = orig;
        btn.textContent = "Copied";
        window.setTimeout(() => {
          if (btn.isConnected) btn.textContent = orig;
        }, 1600);
      }
      notify(okMsg || "Copied to clipboard.");
    };
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard.writeText(String(text || "")).then(done).catch(() => notify("Clipboard unavailable."));
    } else {
      notify("Clipboard unavailable.");
    }
  }

  function downloadJsonFile(filename, obj) {
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function makeSvgIcon(kind) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("width", "16");
    svg.setAttribute("height", "16");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.6");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");

    const addPath = (d) => {
      const p = document.createElementNS(SVG_NS, "path");
      p.setAttribute("d", d);
      svg.appendChild(p);
    };
    const addCircle = (cx, cy, r) => {
      const c = document.createElementNS(SVG_NS, "circle");
      c.setAttribute("cx", String(cx));
      c.setAttribute("cy", String(cy));
      c.setAttribute("r", String(r));
      svg.appendChild(c);
    };

    if (kind === "bell") {
      addPath("M10.268 21a2 2 0 0 0 3.464 0");
      addPath("M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326");
    } else {
      addCircle(12, 12, 10);
      addPath("M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20");
      addPath("M2 12h20");
    }
    return svg;
  }

  /* ==========================================================================
     1. Multi-Locale Dictionary, RTL/LTR Switcher & 12h/24h Time Formatter
     ========================================================================== */

  function t(key, fallback) {
    const dict = DICTIONARY[currentLocale] || DICTIONARY.en;
    if (Object.prototype.hasOwnProperty.call(dict, key)) return dict[key];
    if (Object.prototype.hasOwnProperty.call(DICTIONARY.en, key)) return DICTIONARY.en[key];
    return fallback !== undefined ? String(fallback) : String(key);
  }

  function isRtlLocale(code) {
    const info = LOCALE_MAP[code || currentLocale];
    return Boolean(info && info.dir === "rtl");
  }

  function formatTime(value, opts = {}) {
    const hour12 = (opts.format || currentTimeFormat) !== "24h";
    const loc = opts.locale || currentLocale || "en";
    if (typeof value === "string" && /^\d{1,2}:\d{2}(:\d{2})?$/.test(value.trim())) {
      const [hh, mm] = value.trim().split(":").map(Number);
      const d = new Date(Date.UTC(2026, 0, 1, hh % 24, mm % 60, 0));
      try {
        return new Intl.DateTimeFormat(loc, {
          hour: "2-digit",
          minute: "2-digit",
          hour12,
          timeZone: "UTC",
        }).format(d);
      } catch {
        return value;
      }
    }
    const d = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(d.getTime())) return String(value || "—");
    try {
      const cfg = { hour: "2-digit", minute: "2-digit", hour12 };
      if (opts.timeZone) cfg.timeZone = opts.timeZone;
      return new Intl.DateTimeFormat(loc, cfg).format(d);
    } catch {
      return d.toISOString().slice(11, 16);
    }
  }

  function formatDateTime(iso, opts = {}) {
    if (!iso) return "—";
    const d = iso instanceof Date ? iso : new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    const hour12 = (opts.format || currentTimeFormat) !== "24h";
    const loc = opts.locale || currentLocale || "en";
    try {
      const cfg = {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12,
      };
      if (opts.timeZone) cfg.timeZone = opts.timeZone;
      return new Intl.DateTimeFormat(loc, cfg).format(d);
    } catch {
      return d.toISOString();
    }
  }

  function applyDomTranslations() {
    if (typeof document === "undefined") return;
    const info = LOCALE_MAP[currentLocale] || LOCALE_MAP.en;
    document.documentElement.lang = info.code;
    document.documentElement.dir = info.dir;
    document.documentElement.dataset.locale = info.code;
    document.documentElement.dataset.timeFormat = currentTimeFormat;

    for (const binding of DOM_BINDINGS) {
      const node = document.querySelector(binding.selector);
      if (!node) continue;
      if (!originalDomText.has(node)) {
        originalDomText.set(node, node.textContent);
      }
      if (info.code === "en") {
        node.textContent = originalDomText.get(node);
      } else {
        node.textContent = t(binding.key, originalDomText.get(node));
      }
    }

    document.querySelectorAll("[data-i18n]").forEach((node) => {
      const key = node.dataset.i18n;
      if (key) node.textContent = t(key, node.textContent);
    });

    updateHeaderControls();
  }

  function setLocale(code, persist = true) {
    const normalized = String(code || "en").trim().toLowerCase().slice(0, 5);
    const match = LOCALE_MAP[normalized] || LOCALE_MAP[normalized.slice(0, 2)] || LOCALE_MAP.en;
    currentLocale = match.code;
    if (persist) safeWriteStorage(LOCALE_KEY, currentLocale);
    applyDomTranslations();
    renderAllSettingsCards();
    renderAnnouncementsBanner();
    if (activeDrawer && activeDrawer.open) renderNotifDrawerBody();
    window.dispatchEvent(new CustomEvent("omni:locale-changed", {
      detail: { locale: currentLocale, dir: match.dir, timeFormat: currentTimeFormat },
    }));
    return { locale: currentLocale, dir: match.dir };
  }

  function setTimeFormat(fmt, persist = true) {
    const normalized = fmt === "24h" ? "24h" : "12h";
    currentTimeFormat = normalized;
    if (persist) safeWriteStorage(TIME_FMT_KEY, normalized);
    if (typeof document !== "undefined") {
      document.documentElement.dataset.timeFormat = currentTimeFormat;
    }
    renderAllSettingsCards();
    if (activeDrawer && activeDrawer.open) renderNotifDrawerBody();
    window.dispatchEvent(new CustomEvent("omni:time-format-changed", {
      detail: { timeFormat: currentTimeFormat, locale: currentLocale },
    }));
    return currentTimeFormat;
  }

  function loadInitialPrefs() {
    const savedLoc = safeReadStorage(LOCALE_KEY, "en");
    currentLocale = LOCALE_MAP[savedLoc] ? savedLoc : "en";
    const savedFmt = safeReadStorage(TIME_FMT_KEY, "12h");
    currentTimeFormat = savedFmt === "24h" ? "24h" : "12h";
    const localPrefs = safeReadJson(LOCAL_PREFS_KEY, null);
    if (localPrefs && typeof localPrefs === "object") {
      notifPrefs = normalizePrefs(localPrefs);
    }
  }

  function normalizePrefs(raw) {
    const src = raw && typeof raw === "object" ? raw : {};
    const freq = DIGEST_FREQUENCIES.includes(src.digest_frequency) ? src.digest_frequency : "daily";
    const srcEv = src.events && typeof src.events === "object" ? src.events : {};
    const events = {};
    for (const ev of NOTIFICATION_EVENTS) {
      events[ev.key] = srcEv[ev.key] !== false;
    }
    return {
      digest_frequency: freq,
      email_enabled: src.email_enabled !== false,
      in_app_enabled: src.in_app_enabled !== false,
      events,
      quiet_hours_start: cleanStr(src.quiet_hours_start || "", 5),
      quiet_hours_end: cleanStr(src.quiet_hours_end || "", 5),
      timezone: cleanStr(src.timezone || "", 64) || (() => {
        try {
          return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Karachi";
        } catch {
          return "Asia/Karachi";
        }
      })(),
    };
  }

  /* ==========================================================================
     2. Server Data Loaders (Notifications, Announcements, Branding, Admin)
     ========================================================================== */

  async function apiFetch(path, opts) {
    const fn = hooks()?.beFetch;
    if (typeof fn !== "function") {
      throw new Error("Backend client unavailable");
    }
    return fn(path, opts);
  }

  async function loadNotifications() {
    if (!isSignedIn()) {
      notifications = [];
      unreadCount = 0;
      updateHeaderControls();
      renderNotifSettingsCard();
      if (activeDrawer && activeDrawer.open) renderNotifDrawerBody();
      return { notifications, unread_count: 0, prefs: notifPrefs };
    }
    try {
      const qs = wsQuery({
        unread_only: unreadOnlyFilter ? "1" : "",
        limit: 40,
      });
      const res = await apiFetch("/api/notifications" + qs);
      notifications = Array.isArray(res?.notifications) ? res.notifications : [];
      unreadCount = Number.isFinite(Number(res?.unread_count))
        ? Number(res.unread_count)
        : notifications.filter((n) => !n.read).length;
      if (res?.prefs && typeof res.prefs === "object") {
        notifPrefs = normalizePrefs(res.prefs);
      }
    } catch {
      // Keep graceful offline/unmounted fallback
    }
    updateHeaderControls();
    renderNotifSettingsCard();
    if (activeDrawer && activeDrawer.open) renderNotifDrawerBody();
    return { notifications, unread_count: unreadCount, prefs: notifPrefs };
  }

  async function loadNotificationPrefs() {
    if (!isSignedIn()) return notifPrefs;
    try {
      const res = await apiFetch("/api/notifications/prefs");
      if (res?.prefs && typeof res.prefs === "object") {
        notifPrefs = normalizePrefs(res.prefs);
        renderNotifSettingsCard();
        if (activeDrawer && activeDrawer.open) renderNotifDrawerBody();
      }
    } catch {}
    return notifPrefs;
  }

  async function saveNotificationPrefs(nextPrefs) {
    notifPrefs = normalizePrefs(nextPrefs);
    safeWriteJson(LOCAL_PREFS_KEY, notifPrefs);
    if (!isSignedIn()) {
      renderNotifSettingsCard();
      if (activeDrawer && activeDrawer.open) renderNotifDrawerBody();
      notify(t("prefsSavedLocal"));
      return { ok: true, localOnly: true, prefs: notifPrefs };
    }
    try {
      const res = await apiFetch("/api/notifications/prefs", {
        method: "PUT",
        body: notifPrefs,
      });
      if (res?.prefs) notifPrefs = normalizePrefs(res.prefs);
      renderNotifSettingsCard();
      if (activeDrawer && activeDrawer.open) renderNotifDrawerBody();
      notify(t("prefsSaved"));
      return { ok: true, prefs: notifPrefs };
    } catch (err) {
      notify(cleanStr(err?.message || "Failed to save notification preferences.", 160));
      return { ok: false, error: err?.message || "save_failed" };
    }
  }

  async function markNotificationRead(id) {
    if (!id) return false;
    const item = notifications.find((n) => String(n.id) === String(id));
    if (item && !item.read) {
      item.read = true;
      item.read_at = new Date().toISOString();
      unreadCount = Math.max(0, unreadCount - 1);
    }
    if (isSignedIn()) {
      try {
        await apiFetch(`/api/notifications/${encodeURIComponent(String(id))}/read`, { method: "POST" });
      } catch {}
    }
    updateHeaderControls();
    renderNotifSettingsCard();
    if (activeDrawer && activeDrawer.open) renderNotifDrawerBody();
    return true;
  }

  async function markAllNotificationsRead() {
    for (const n of notifications) {
      if (!n.read) {
        n.read = true;
        n.read_at = new Date().toISOString();
      }
    }
    unreadCount = 0;
    if (isSignedIn()) {
      try {
        await apiFetch("/api/notifications/read-all", { method: "POST" });
      } catch {}
    }
    updateHeaderControls();
    renderNotifSettingsCard();
    if (activeDrawer && activeDrawer.open) renderNotifDrawerBody();
    return true;
  }

  async function loadAnnouncements() {
    if (!isSignedIn()) {
      announcements = [];
      renderAnnouncementsBanner();
      return announcements;
    }
    try {
      const res = await apiFetch("/api/announcements");
      announcements = Array.isArray(res?.announcements) ? res.announcements : [];
    } catch {
      announcements = [];
    }
    renderAnnouncementsBanner();
    updateHeaderControls();
    if (activeDrawer && activeDrawer.open) renderNotifDrawerBody();
    return announcements;
  }

  async function loadWhiteLabelAndCapabilities() {
    if (!isSignedIn()) {
      tenantBranding = null;
      embedEnabled = false;
      isSuperAdmin = false;
      saasBillingEnabled = false;
      adminOverview = null;
      adminAnnouncements = [];
      clearEphemeralSecrets();
      renderWhiteLabelCard();
      renderSuperAdminCard();
      return;
    }
    try {
      const st = await apiFetch("/api/admin/status");
      isSuperAdmin = Boolean(st?.is_superadmin);
      embedEnabled = Boolean(st?.embed_enabled);
      saasBillingEnabled = Boolean(st?.saas_billing_enabled);
    } catch {
      isSuperAdmin = false;
    }
    try {
      const br = await apiFetch("/api/enterprise/branding" + wsQuery());
      tenantBranding = br?.branding || null;
      if (typeof br?.embed_enabled === "boolean") embedEnabled = br.embed_enabled;
    } catch {
      tenantBranding = null;
    }
    renderWhiteLabelCard();
    if (isSuperAdmin) {
      await loadAdminOverview();
    } else {
      adminOverview = null;
      adminAnnouncements = [];
      renderSuperAdminCard();
    }
  }

  async function loadAdminOverview() {
    if (!isSignedIn() || !isSuperAdmin) {
      renderSuperAdminCard();
      return null;
    }
    try {
      adminOverview = await apiFetch("/api/admin/overview");
    } catch {
      adminOverview = null;
    }
    try {
      const annRes = await apiFetch("/api/announcements?include_inactive=1");
      adminAnnouncements = Array.isArray(annRes?.announcements) ? annRes.announcements : [];
    } catch {
      adminAnnouncements = [];
    }
    renderSuperAdminCard();
    return adminOverview;
  }

  /* ==========================================================================
     3. Header Controls (Locale Switcher + Server Notifications Bell)
        & System Announcements Top Banner
     ========================================================================== */

  function mountHeaderControls() {
    const actions = document.querySelector(".app-header .shell-header-actions") || document.querySelector(".app-header");
    if (!actions) return;

    if (!document.getElementById("omni-locale-btn")) {
      const locBtn = el("button", "ghost small", (LOCALE_MAP[currentLocale] || LOCALE_MAP.en).short);
      locBtn.type = "button";
      locBtn.id = "omni-locale-btn";
      locBtn.setAttribute("aria-label", t("headerLocaleLabel"));
      locBtn.title = t("headerLocaleLabel");
      locBtn.addEventListener("click", () => openLocaleQuickDialog(locBtn));
      const firstChild = actions.firstChild;
      if (firstChild) actions.insertBefore(locBtn, firstChild);
      else actions.appendChild(locBtn);
    }

    if (!document.getElementById("omni-inbox-bell-btn")) {
      const bellBtn = el("button", "shell-icon-btn");
      bellBtn.type = "button";
      bellBtn.id = "omni-inbox-bell-btn";
      bellBtn.setAttribute("aria-haspopup", "dialog");
      bellBtn.setAttribute("aria-label", t("headerInboxLabel"));
      bellBtn.title = t("headerInboxLabel");
      bellBtn.appendChild(makeSvgIcon("bell"));
      const badge = el("span", "shell-notif-badge");
      badge.id = "omni-inbox-badge";
      badge.hidden = true;
      bellBtn.appendChild(badge);
      bellBtn.addEventListener("click", () => openNotifDrawer("inbox", bellBtn));
      const locBtn = document.getElementById("omni-locale-btn");
      if (locBtn && locBtn.nextSibling) {
        actions.insertBefore(bellBtn, locBtn.nextSibling);
      } else {
        actions.appendChild(bellBtn);
      }
    }

    updateHeaderControls();
  }

  function updateHeaderControls() {
    const locBtn = document.getElementById("omni-locale-btn");
    if (locBtn) {
      const info = LOCALE_MAP[currentLocale] || LOCALE_MAP.en;
      locBtn.textContent = info.short;
      locBtn.setAttribute("aria-label", `${t("headerLocaleLabel")} (${info.name})`);
      locBtn.title = `${info.nativeName} · ${info.dir.toUpperCase()} · ${currentTimeFormat}`;
    }
    const badge = document.getElementById("omni-inbox-badge");
    const bellBtn = document.getElementById("omni-inbox-bell-btn");
    const dismissed = new Set(safeReadJson(DISMISSED_ANN_KEY, []));
    const activeAnnCount = announcements.filter((a) => a && a.active !== false && !dismissed.has(String(a.id))).length;
    const total = unreadCount + activeAnnCount;
    if (badge) {
      if (total > 0) {
        badge.textContent = total > 99 ? "99+" : String(total);
        badge.hidden = false;
      } else {
        badge.textContent = "";
        badge.hidden = true;
      }
    }
    if (bellBtn) {
      bellBtn.setAttribute("aria-label", `${t("headerInboxLabel")}${total > 0 ? ` (${total})` : ""}`);
    }
  }

  function renderAnnouncementsBanner() {
    const main = document.getElementById("main");
    if (!main) return;
    let host = document.getElementById("omni-announcements-banner");
    const dismissed = new Set(safeReadJson(DISMISSED_ANN_KEY, []));
    const visible = announcements.filter((a) => a && a.active !== false && !dismissed.has(String(a.id)));

    if (!visible.length) {
      if (host) host.hidden = true;
      return;
    }

    if (!host) {
      host = el("div", "ah-hub-root");
      host.id = "omni-announcements-banner";
      host.setAttribute("role", "region");
      host.setAttribute("aria-label", t("announcementsTab"));
      main.insertBefore(host, main.firstChild);
    }
    host.hidden = false;
    const frag = document.createDocumentFragment();
    for (const ann of visible) {
      const sev = ann.severity === "error" || ann.severity === "warning" ? ann.severity : "info";
      const cls = sev === "warning" ? "ah-secret-callout" : "ta-verify-banner";
      const card = el("div", cls);
      if (sev === "error") card.dataset.state = "err";
      else if (sev === "info") card.dataset.state = "ok";

      const head = el("div", "ah-secret-head");
      const titleRow = el("div", "row");
      const tag = el("span", "shell-notif-tag " + (sev === "error" ? "is-danger" : sev === "warning" ? "is-warn" : "is-info"), sev.toUpperCase());
      const title = el("strong", "", cleanStr(ann.title || "Announcement", 140));
      titleRow.append(tag, title);
      head.appendChild(titleRow);

      if (ann.dismissible !== false) {
        const dismissBtn = el("button", "ghost small", t("dismiss"));
        dismissBtn.type = "button";
        dismissBtn.addEventListener("click", () => {
          dismissed.add(String(ann.id));
          safeWriteJson(DISMISSED_ANN_KEY, [...dismissed].slice(-100));
          renderAnnouncementsBanner();
          updateHeaderControls();
        });
        head.appendChild(dismissBtn);
      }

      const body = el("p", "desc", cleanStr(ann.message || "", 600));
      card.append(head, body);
      frag.appendChild(card);
    }
    host.replaceChildren(frag);
  }

  /* ==========================================================================
     4. Quick Locale Switcher Dialog & Full Notifications/Digest Drawer
     ========================================================================== */

  function closeActiveDrawer() {
    if (!activeDrawer) return;
    const dlg = activeDrawer;
    if (dlg.open) dlg.close();
    dlg.remove();
    activeDrawer = null;
    if (activeDrawerOpener && typeof activeDrawerOpener.focus === "function" && activeDrawerOpener.isConnected) {
      activeDrawerOpener.focus();
    }
    activeDrawerOpener = null;
  }

  function openLocaleQuickDialog(opener) {
    closeActiveDrawer();
    activeDrawerOpener = opener || document.activeElement;
    const dlg = el("dialog", "ask cr-dialog");
    dlg.id = "omni-locale-dialog";
    dlg.setAttribute("aria-labelledby", "omni-locale-dlg-title");
    activeDrawer = dlg;

    const pad = el("div", "ask-pad");
    const head = el("div", "cr-modal-head");
    const titleWrap = el("div");
    const h2 = el("h2", "sheet-title", t("i18nTitle"));
    h2.id = "omni-locale-dlg-title";
    titleWrap.append(h2, el("p", "sub", t("i18nSub")));
    const closeBtn = el("button", "ghost small", t("close"));
    closeBtn.type = "button";
    closeBtn.addEventListener("click", closeActiveDrawer);
    head.append(titleWrap, closeBtn);

    const body = el("div", "cr-modal-body");
    const locGrid = el("div", "cr-grid-2");
    for (const loc of LOCALES) {
      const btn = el("button", "ghost", `${loc.nativeName} (${loc.name} · ${loc.dir.toUpperCase()})`);
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(loc.code === currentLocale));
      btn.addEventListener("click", () => {
        setLocale(loc.code);
        closeActiveDrawer();
        notify(`${loc.nativeName} (${loc.dir.toUpperCase()})`);
      });
      locGrid.appendChild(btn);
    }

    const fmtRow = el("div", "row");
    const b12 = el("button", "chipbtn", t("time12h"));
    b12.type = "button";
    b12.setAttribute("aria-pressed", String(currentTimeFormat === "12h"));
    b12.addEventListener("click", () => {
      setTimeFormat("12h");
      b12.setAttribute("aria-pressed", "true");
      b24.setAttribute("aria-pressed", "false");
    });
    const b24 = el("button", "chipbtn", t("time24h"));
    b24.type = "button";
    b24.setAttribute("aria-pressed", String(currentTimeFormat === "24h"));
    b24.addEventListener("click", () => {
      setTimeFormat("24h");
      b24.setAttribute("aria-pressed", "true");
      b12.setAttribute("aria-pressed", "false");
    });
    fmtRow.append(b12, b24);

    body.append(el("span", "flabel", t("languageLabel")), locGrid, el("span", "flabel", t("timeFormatLabel")), fmtRow);
    pad.append(head, body);
    dlg.appendChild(pad);
    dlg.addEventListener("cancel", (e) => {
      e.preventDefault();
      closeActiveDrawer();
    });
    document.body.appendChild(dlg);
    dlg.showModal();
  }

  function openNotifDrawer(tab = "inbox", opener) {
    closeActiveDrawer();
    drawerTab = tab || "inbox";
    activeDrawerOpener = opener || document.activeElement;
    const dlg = el("dialog", "ask cr-dialog ta-hitl-dialog");
    dlg.id = "omni-notif-drawer";
    dlg.setAttribute("aria-labelledby", "omni-notif-drawer-title");
    activeDrawer = dlg;

    const pad = el("div", "ask-pad");
    const head = el("div", "cr-modal-head");
    const titleWrap = el("div");
    const h2 = el("h2", "sheet-title", t("notifTitle"));
    h2.id = "omni-notif-drawer-title";
    titleWrap.append(h2, el("p", "sub", t("notifSub")));
    const closeBtn = el("button", "ghost small", t("close"));
    closeBtn.type = "button";
    closeBtn.addEventListener("click", closeActiveDrawer);
    head.append(titleWrap, closeBtn);

    const body = el("div", "cr-modal-body");
    body.id = "omni-notif-drawer-body";
    pad.append(head, body);
    dlg.appendChild(pad);
    dlg.addEventListener("cancel", (e) => {
      e.preventDefault();
      closeActiveDrawer();
    });
    document.body.appendChild(dlg);
    dlg.showModal();

    renderNotifDrawerBody();
    if (isSignedIn()) {
      void loadNotifications();
      void loadAnnouncements();
    }
  }

  function buildDigestPrefsForm(afterSaveCb) {
    const form = el("form", "ah-form");
    form.noValidate = true;

    const freqWrap = el("div", "field");
    freqWrap.appendChild(el("span", "flabel", t("digestFreqLabel")));
    const freqRow = el("div", "row");
    const freqLabels = {
      instant: t("freqInstant"),
      daily: t("freqDaily"),
      weekly: t("freqWeekly"),
      off: t("freqOff"),
    };
    let selectedFreq = notifPrefs.digest_frequency;
    const freqBtns = [];
    for (const freq of DIGEST_FREQUENCIES) {
      const btn = el("button", "chipbtn", freqLabels[freq] || freq);
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(freq === selectedFreq));
      btn.addEventListener("click", () => {
        selectedFreq = freq;
        freqBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.freq === selectedFreq)));
      });
      btn.dataset.freq = freq;
      freqBtns.push(btn);
      freqRow.appendChild(btn);
    }
    freqWrap.appendChild(freqRow);

    const toggleRow = el("div", "cr-grid-2");
    const inAppLbl = el("label", "dc-check");
    const inAppChk = document.createElement("input");
    inAppChk.type = "checkbox";
    inAppChk.checked = notifPrefs.in_app_enabled;
    inAppLbl.append(inAppChk, el("span", "", t("inAppEnabled")));

    const emailLbl = el("label", "dc-check");
    const emailChk = document.createElement("input");
    emailChk.type = "checkbox";
    emailChk.checked = notifPrefs.email_enabled;
    emailLbl.append(emailChk, el("span", "", t("emailEnabled")));
    toggleRow.append(inAppLbl, emailLbl);

    const evWrap = el("div", "field");
    evWrap.appendChild(el("span", "flabel", t("eventTriggersLabel")));
    const evGrid = el("div", "cr-check-grid ah-scope-grid");
    const evChecks = new Map();
    for (const ev of NOTIFICATION_EVENTS) {
      const lbl = el("label", "dc-check ah-check-compact");
      const chk = document.createElement("input");
      chk.type = "checkbox";
      chk.checked = notifPrefs.events[ev.key] !== false;
      evChecks.set(ev.key, chk);
      lbl.append(chk, el("span", "", t(ev.labelKey)));
      evGrid.appendChild(lbl);
    }
    evWrap.appendChild(evGrid);

    const quietGrid = el("div", "cr-grid-2");
    const qStartWrap = el("div", "field");
    const qStartId = "omni-q-start-" + Math.random().toString(36).slice(2, 6);
    const qStartLbl = el("label", "flabel", t("quietStartLabel"));
    qStartLbl.htmlFor = qStartId;
    const qStartInput = document.createElement("input");
    qStartInput.id = qStartId;
    qStartInput.type = "time";
    qStartInput.value = notifPrefs.quiet_hours_start || "";
    qStartWrap.append(qStartLbl, qStartInput);

    const qEndWrap = el("div", "field");
    const qEndId = "omni-q-end-" + Math.random().toString(36).slice(2, 6);
    const qEndLbl = el("label", "flabel", t("quietEndLabel"));
    qEndLbl.htmlFor = qEndId;
    const qEndInput = document.createElement("input");
    qEndInput.id = qEndId;
    qEndInput.type = "time";
    qEndInput.value = notifPrefs.quiet_hours_end || "";
    qEndWrap.append(qEndLbl, qEndInput);
    quietGrid.append(qStartWrap, qEndWrap);

    const tzWrap = el("div", "field");
    const tzId = "omni-digest-tz-" + Math.random().toString(36).slice(2, 6);
    const tzLbl = el("label", "flabel", t("timezoneLabel"));
    tzLbl.htmlFor = tzId;
    const tzInput = document.createElement("input");
    tzInput.id = tzId;
    tzInput.type = "text";
    tzInput.value = notifPrefs.timezone || "Asia/Karachi";
    tzInput.placeholder = "Asia/Karachi";
    tzWrap.append(tzLbl, tzInput);

    const actions = el("div", "row");
    const saveBtn = el("button", "btn", t("savePrefs"));
    saveBtn.type = "submit";
    actions.appendChild(saveBtn);

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const events = {};
      for (const [k, chk] of evChecks.entries()) events[k] = chk.checked;
      saveBtn.disabled = true;
      await saveNotificationPrefs({
        digest_frequency: selectedFreq,
        in_app_enabled: inAppChk.checked,
        email_enabled: emailChk.checked,
        events,
        quiet_hours_start: qStartInput.value,
        quiet_hours_end: qEndInput.value,
        timezone: tzInput.value,
      });
      saveBtn.disabled = false;
      if (typeof afterSaveCb === "function") afterSaveCb();
    });

    form.append(freqWrap, toggleRow, evWrap, quietGrid, tzWrap, actions);
    return form;
  }

  function renderNotifDrawerBody() {
    const body = document.getElementById("omni-notif-drawer-body");
    if (!body) return;

    const frag = document.createDocumentFragment();
    const tabBar = el("div", "cr-channel-tabs");
    tabBar.setAttribute("role", "tablist");
    const tabs = [
      { id: "inbox", label: `${t("allTab")} (${unreadCount})` },
      { id: "announcements", label: `${t("announcementsTab")} (${announcements.length})` },
      { id: "digest", label: t("digestTab") },
    ];
    for (const tb of tabs) {
      const btn = el("button", "cr-tab-btn", tb.label);
      btn.type = "button";
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", String(drawerTab === tb.id));
      btn.addEventListener("click", () => {
        drawerTab = tb.id;
        renderNotifDrawerBody();
      });
      tabBar.appendChild(btn);
    }
    frag.appendChild(tabBar);

    if (!isSignedIn()) {
      frag.appendChild(el("p", "hintline", t("signInForServerNotifs")));
    }

    if (drawerTab === "inbox") {
      const toolbar = el("div", "row");
      const unreadLbl = el("label", "dc-check ah-check-compact");
      const unreadChk = document.createElement("input");
      unreadChk.type = "checkbox";
      unreadChk.checked = unreadOnlyFilter;
      unreadChk.addEventListener("change", () => {
        unreadOnlyFilter = unreadChk.checked;
        void loadNotifications();
      });
      unreadLbl.append(unreadChk, el("span", "", t("unreadOnlyFilter")));

      const refreshBtn = el("button", "ghost small", t("refreshBtn"));
      refreshBtn.type = "button";
      refreshBtn.addEventListener("click", () => void loadNotifications());

      const markAllBtn = el("button", "ghost small", t("markAllRead"));
      markAllBtn.type = "button";
      markAllBtn.disabled = unreadCount === 0;
      markAllBtn.addEventListener("click", () => void markAllNotificationsRead());
      toolbar.append(unreadLbl, refreshBtn, markAllBtn);
      frag.appendChild(toolbar);

      const list = el("div", "list");
      const shown = unreadOnlyFilter ? notifications.filter((n) => !n.read) : notifications;
      if (!shown.length) {
        list.appendChild(el("div", "empty", t("noNotifications")));
      } else {
        for (const n of shown) {
          const item = el("div", "item");
          const main = el("div", "main");
          const meta = el("div", "meta");
          const tagCls = n.event_type === "post.failed" || n.event_type === "agent.trust_alert"
            ? "is-danger"
            : n.event_type === "approval.requested"
              ? "is-warn"
              : "is-accent";
          meta.append(
            el("span", "shell-notif-tag " + tagCls, cleanStr(n.event_type || "notice", 48)),
            el("span", "meta-text", formatDateTime(n.created_at))
          );
          if (!n.read) {
            meta.appendChild(el("span", "cr-tag-pill", t("unreadBadge")));
          }
          main.append(
            meta,
            el("div", "title", cleanStr(n.title || "Notification", 160)),
            el("p", "desc", cleanStr(n.body || "", 400))
          );
          const acts = el("div", "acts");
          if (!n.read) {
            const readBtn = el("button", "ghost small", t("markRead"));
            readBtn.type = "button";
            readBtn.addEventListener("click", () => void markNotificationRead(n.id));
            acts.appendChild(readBtn);
          }
          item.append(main, acts);
          list.appendChild(item);
        }
      }
      frag.appendChild(list);
    } else if (drawerTab === "announcements") {
      const list = el("div", "list");
      if (!announcements.length) {
        list.appendChild(el("div", "empty", t("noAnnouncements")));
      } else {
        for (const a of announcements) {
          const item = el("div", "item");
          const main = el("div", "main");
          const sev = a.severity === "error" || a.severity === "warning" ? a.severity : "info";
          const meta = el("div", "meta");
          meta.append(
            el("span", "shell-notif-tag " + (sev === "error" ? "is-danger" : sev === "warning" ? "is-warn" : "is-info"), sev.toUpperCase()),
            el("span", "meta-text", formatDateTime(a.created_at))
          );
          main.append(
            meta,
            el("div", "title", cleanStr(a.title || "Announcement", 140)),
            el("p", "desc", cleanStr(a.message || "", 500))
          );
          item.appendChild(main);
          list.appendChild(item);
        }
      }
      frag.appendChild(list);
    } else {
      frag.appendChild(buildDigestPrefsForm());
    }

    body.replaceChildren(frag);
  }

  /* ==========================================================================
     5. Settings Cards (#s-settings .settings-layout)
        - Language / RTL / 12h-24h
        - Notifications & Email Digest Preferences
        - White-Label Branding & Headless Embed
        - SuperAdmin Operations & Diagnostics (Strictly gated by is_superadmin!)
     ========================================================================== */

  function ensureSettingsCard(id) {
    const layout = document.querySelector("#s-settings .settings-layout");
    if (!layout) return null;
    let card = document.getElementById(id);
    if (!card) {
      card = el("section", "workspace-surface ah-settings-card");
      card.id = id;
      layout.appendChild(card);
    }
    return card;
  }

  function renderI18nSettingsCard() {
    const card = ensureSettingsCard("omni-i18n-settings-card");
    if (!card) return;
    const info = LOCALE_MAP[currentLocale] || LOCALE_MAP.en;

    const frag = document.createDocumentFragment();
    frag.append(el("h2", "sectitle", t("i18nTitle")), el("p", "sub", t("i18nSub")));

    const kpis = el("div", "ah-settings-kpis");
    const k1 = el("div", "ah-mini-stat");
    k1.append(el("span", "meta-text", t("languageLabel")), el("span", "ah-mini-val", `${info.nativeName} (${info.code})`));
    const k2 = el("div", "ah-mini-stat");
    k2.append(el("span", "meta-text", t("directionLabel")), el("span", "ah-mini-val", info.dir === "rtl" ? t("directionRtl") : t("directionLtr")));
    const k3 = el("div", "ah-mini-stat");
    k3.append(el("span", "meta-text", t("clockPreviewLabel")), el("span", "ah-mini-val", formatTime("19:30")));
    kpis.append(k1, k2, k3);
    frag.appendChild(kpis);

    const grid = el("div", "cr-grid-2");
    const locWrap = el("div", "field");
    const locLbl = el("label", "flabel", t("languageLabel"));
    locLbl.htmlFor = "omni-settings-locale";
    const locSel = document.createElement("select");
    locSel.id = "omni-settings-locale";
    for (const loc of LOCALES) {
      const opt = document.createElement("option");
      opt.value = loc.code;
      opt.textContent = `${loc.nativeName} — ${loc.name} (${loc.dir.toUpperCase()})`;
      locSel.appendChild(opt);
    }
    locSel.value = currentLocale;
    locSel.addEventListener("change", () => setLocale(locSel.value));
    locWrap.append(locLbl, locSel);

    const fmtWrap = el("div", "field");
    fmtWrap.appendChild(el("span", "flabel", t("timeFormatLabel")));
    const fmtRow = el("div", "row");
    const btn12 = el("button", "chipbtn", t("time12h"));
    btn12.type = "button";
    btn12.setAttribute("aria-pressed", String(currentTimeFormat === "12h"));
    btn12.addEventListener("click", () => setTimeFormat("12h"));
    const btn24 = el("button", "chipbtn", t("time24h"));
    btn24.type = "button";
    btn24.setAttribute("aria-pressed", String(currentTimeFormat === "24h"));
    btn24.addEventListener("click", () => setTimeFormat("24h"));
    fmtRow.append(btn12, btn24);
    fmtWrap.appendChild(fmtRow);
    grid.append(locWrap, fmtWrap);

    const acts = el("div", "row");
    if (currentLocale !== "en") {
      const resetBtn = el("button", "ghost small", t("resetEnglish"));
      resetBtn.type = "button";
      resetBtn.addEventListener("click", () => setLocale("en"));
      acts.appendChild(resetBtn);
    }
    const openInbox = el("button", "ghost small", t("openInboxDrawer"));
    openInbox.type = "button";
    openInbox.addEventListener("click", () => openNotifDrawer("inbox", openInbox));
    acts.appendChild(openInbox);

    frag.append(grid, acts);
    card.replaceChildren(frag);
  }

  function renderNotifSettingsCard() {
    const card = ensureSettingsCard("omni-notif-prefs-card");
    if (!card) return;

    const frag = document.createDocumentFragment();
    frag.append(el("h2", "sectitle", t("notifTitle")), el("p", "sub", t("notifSub")));

    const topRow = el("div", "row");
    const openBtn = el("button", "btn", `${t("openInboxDrawer")} (${unreadCount})`);
    openBtn.type = "button";
    openBtn.addEventListener("click", () => openNotifDrawer("inbox", openBtn));
    const refreshBtn = el("button", "ghost small", t("refreshBtn"));
    refreshBtn.type = "button";
    refreshBtn.addEventListener("click", () => {
      void loadNotifications();
      void loadAnnouncements();
    });
    const readAllBtn = el("button", "ghost small", t("markAllRead"));
    readAllBtn.type = "button";
    readAllBtn.disabled = unreadCount === 0;
    readAllBtn.addEventListener("click", () => void markAllNotificationsRead());
    topRow.append(openBtn, refreshBtn, readAllBtn);
    frag.appendChild(topRow);

    if (!isSignedIn()) {
      frag.appendChild(el("p", "hintline", t("signInForServerNotifs")));
    }

    frag.appendChild(buildDigestPrefsForm());
    card.replaceChildren(frag);
  }

  function renderWhiteLabelCard() {
    const card = ensureSettingsCard("omni-whitelabel-card");
    if (!card) return;

    const frag = document.createDocumentFragment();
    frag.append(el("h2", "sectitle", t("wlTitle")), el("p", "sub", t("wlSub")));
    frag.appendChild(el("p", "hintline", t("wlFrozenNote")));

    if (!isSignedIn()) {
      frag.appendChild(el("p", "meta-text", t("signInForServerNotifs")));
      card.replaceChildren(frag);
      return;
    }

    const br = tenantBranding || {
      brand_name: "OmniSocial",
      support_url: "",
      custom_domain: "",
      logo_url: "",
      accent_color: "#6938dc",
      hide_powered_by: false,
      embed_allowed_origins: [],
    };

    const form = el("form", "ah-form");
    form.noValidate = true;

    const makeInput = (id, labelKey, value, type = "text", placeholder = "") => {
      const wrap = el("div", "field");
      const lbl = el("label", "flabel", t(labelKey));
      lbl.htmlFor = id;
      const inp = document.createElement("input");
      inp.id = id;
      inp.type = type;
      inp.value = value || "";
      inp.placeholder = placeholder;
      inp.autocomplete = "off";
      wrap.append(lbl, inp);
      return { wrap, inp };
    };

    const row1 = el("div", "cr-grid-2");
    const fName = makeInput("omni-wl-name", "wlBrandName", br.brand_name, "text", "Acme Social Studio");
    const fDomain = makeInput("omni-wl-domain", "wlCustomDomain", br.custom_domain, "text", "social.example.com");
    row1.append(fName.wrap, fDomain.wrap);

    const row2 = el("div", "cr-grid-2");
    const fSupport = makeInput("omni-wl-support", "wlSupportUrl", br.support_url, "url", "https://support.example.com");
    const fLogo = makeInput("omni-wl-logo", "wlLogoUrl", br.logo_url, "url", "https://example.com/logo.svg");
    row2.append(fSupport.wrap, fLogo.wrap);

    const row3 = el("div", "cr-grid-2");
    const fAccent = makeInput("omni-wl-accent", "wlAccentColor", br.accent_color || "#6938dc", "text", "#6938dc");
    const originsVal = Array.isArray(br.embed_allowed_origins) ? br.embed_allowed_origins.join(", ") : "";
    const fOrigins = makeInput("omni-wl-origins", "wlOrigins", originsVal, "text", "https://app.example.com");
    row3.append(fAccent.wrap, fOrigins.wrap);

    const hideLbl = el("label", "dc-check");
    const hideChk = document.createElement("input");
    hideChk.type = "checkbox";
    hideChk.checked = Boolean(br.hide_powered_by);
    hideLbl.append(hideChk, el("span", "", t("wlHidePoweredBy")));

    const saveBtn = el("button", "btn", t("wlSave"));
    saveBtn.type = "submit";
    const formActs = el("div", "row");
    formActs.appendChild(saveBtn);

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      saveBtn.disabled = true;
      try {
        const origins = cleanStr(fOrigins.inp.value, 1000)
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        const res = await apiFetch("/api/enterprise/branding", {
          method: "PUT",
          body: {
            workspace_id: activeWorkspaceId(),
            brand_name: cleanStr(fName.inp.value, 80),
            custom_domain: cleanStr(fDomain.inp.value, 160),
            support_url: cleanStr(fSupport.inp.value, 400),
            logo_url: cleanStr(fLogo.inp.value, 400),
            accent_color: cleanStr(fAccent.inp.value, 16),
            hide_powered_by: hideChk.checked,
            embed_allowed_origins: origins,
          },
        });
        tenantBranding = res?.branding || tenantBranding;
        notify(t("wlSaved"));
      } catch (err) {
        notify(cleanStr(err?.message || "Could not save branding.", 160));
      } finally {
        saveBtn.disabled = false;
      }
    });

    form.append(row1, row2, row3, hideLbl, formActs);
    frag.appendChild(form);

    // Headless embed token minting (opt-in server flag OMNI_ENTERPRISE_EMBED=1)
    const embedBox = el("div", "panel ah-card");
    embedBox.appendChild(el("h3", "ah-card-title", t("wlEmbedTitle")));
    if (!embedEnabled) {
      embedBox.appendChild(el("p", "hintline", t("wlEmbedDisabled")));
    } else {
      const embForm = el("form", "ah-form");
      embForm.noValidate = true;
      const erow = el("div", "cr-grid-2");
      const eOrigin = makeInput("omni-emb-origin", "wlEmbedOrigin", (br.embed_allowed_origins || [])[0] || "", "url", "https://portal.example.com");
      const eUser = makeInput("omni-emb-user", "wlEmbedExtUser", "", "text", "ext_user_42");
      erow.append(eOrigin.wrap, eUser.wrap);

      const eTtl = makeInput("omni-emb-ttl", "wlEmbedTtl", "3600", "number", "3600");
      eTtl.inp.min = "60";
      eTtl.inp.max = "86400";

      const mintBtn = el("button", "ghost", t("wlMintToken"));
      mintBtn.type = "submit";
      embForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        mintBtn.disabled = true;
        try {
          const res = await apiFetch("/api/enterprise/embed/token", {
            method: "POST",
            body: {
              workspace_id: activeWorkspaceId(),
              origin: cleanStr(eOrigin.inp.value, 400),
              external_user_id: cleanStr(eUser.inp.value, 120) || undefined,
              ttl_seconds: Number(eTtl.inp.value) || 3600,
              scopes: ["post.read", "post.draft", "channel.read"],
            },
          });
          if (res?.token) {
            pendingEmbedToken = {
              token: String(res.token),
              workspace_id: res.workspace_id,
              origin: res.origin,
              expires_at: res.expires_at,
              scopes: Array.isArray(res.scopes) ? res.scopes : [],
            };
            renderWhiteLabelCard();
            notify("Headless embed token issued.");
          }
        } catch (err) {
          notify(cleanStr(err?.message || "Failed to mint embed token.", 160));
        } finally {
          mintBtn.disabled = false;
        }
      });
      embForm.append(erow, eTtl.wrap, mintBtn);
      embedBox.appendChild(embForm);

      if (pendingEmbedToken) {
        const callout = el("div", "ah-secret-callout");
        const cHead = el("div", "ah-secret-head");
        cHead.appendChild(el("strong", "", t("wlTokenNotice")));
        const cActs = el("div", "row");
        const copyTokBtn = el("button", "ghost small", t("wlCopyToken"));
        copyTokBtn.type = "button";
        copyTokBtn.addEventListener("click", () => copyText(pendingEmbedToken.token, copyTokBtn, "Embed token copied."));
        const dismissTokBtn = el("button", "ghost small", t("dismiss"));
        dismissTokBtn.type = "button";
        dismissTokBtn.addEventListener("click", () => {
          clearEphemeralSecrets();
          renderWhiteLabelCard();
        });
        cActs.append(copyTokBtn, dismissTokBtn);
        cHead.appendChild(cActs);
        const code = el("pre", "ah-compact-pre ah-secret-code", pendingEmbedToken.token);
        const expNote = el("p", "meta-text", `Expires: ${formatDateTime(pendingEmbedToken.expires_at)} · Scopes: ${pendingEmbedToken.scopes.join(", ")}`);
        callout.append(cHead, code, expNote);
        embedBox.appendChild(callout);
      }
    }
    frag.appendChild(embedBox);
    card.replaceChildren(frag);
  }

  function renderSuperAdminCard() {
    const card = ensureSettingsCard("omni-superadmin-card");
    if (!card) return;

    // Strictly hide SuperAdmin diagnostics unless backend returns is_superadmin === true!
    if (!isSignedIn() || !isSuperAdmin) {
      card.hidden = true;
      card.replaceChildren();
      return;
    }

    card.hidden = false;
    const frag = document.createDocumentFragment();
    frag.append(el("h2", "sectitle", t("saTitle")), el("p", "sub", t("saSub")));

    const topActs = el("div", "row");
    const refreshHealthBtn = el("button", "ghost small", t("saLoadHealth"));
    refreshHealthBtn.type = "button";
    refreshHealthBtn.addEventListener("click", () => void loadAdminOverview());
    const saBadge = el("span", "ta-trust-badge", `SuperAdmin · SaaS billing ${saasBillingEnabled ? "ON" : "$0 self-hosted"}`);
    saBadge.dataset.trustLevel = "HIGH";
    topActs.append(refreshHealthBtn, saBadge);
    frag.appendChild(topActs);

    // 1. Platform health overview
    const totals = adminOverview?.totals || {};
    const kpis = el("div", "ah-settings-kpis");
    const statSpecs = [
      [t("saUsers"), totals.users],
      [t("saWorkspaces"), totals.workspaces],
      [t("saPosts"), totals.posts],
      [t("saConnections"), totals.connections],
      [t("saDeadLetters"), adminOverview?.dead_letter_count],
      [t("saActiveAnn"), totals.active_announcements],
    ];
    for (const [label, val] of statSpecs) {
      const box = el("div", "ah-mini-stat");
      box.append(
        el("span", "meta-text", label),
        el("span", "ah-mini-val", val === undefined || val === null ? "—" : String(val))
      );
      kpis.appendChild(box);
    }
    frag.appendChild(kpis);

    // Recent failures list
    const failBox = el("div", "panel ah-card");
    failBox.appendChild(el("h3", "ah-card-title", t("saRecentFailures")));
    const failures = Array.isArray(adminOverview?.recent_failures) ? adminOverview.recent_failures : [];
    if (!failures.length) {
      failBox.appendChild(el("p", "hintline", t("saNoFailures")));
    } else {
      const list = el("div", "list");
      for (const f of failures.slice(0, 10)) {
        const row = el("div", "item");
        const main = el("div", "main");
        main.append(
          el("div", "title", cleanStr(f.platform || f.job_type || f.id || "Failure", 120)),
          el("p", "desc", cleanStr(f.last_error || f.error || JSON.stringify(f), 320))
        );
        row.appendChild(main);
        list.appendChild(row);
      }
      failBox.appendChild(list);
    }
    frag.appendChild(failBox);

    // 2. Post debug export (PZ-068 — secret-redacted server bundle)
    const debugBox = el("div", "panel ah-card");
    debugBox.append(el("h3", "ah-card-title", t("saDebugTitle")), el("p", "hintline", t("saDebugHint")));
    const debugForm = el("form", "row");
    debugForm.noValidate = true;
    const postIdInput = document.createElement("input");
    postIdInput.id = "omni-sa-debug-post-id";
    postIdInput.type = "text";
    postIdInput.placeholder = t("saDebugPostId");
    postIdInput.setAttribute("aria-label", t("saDebugPostId"));
    const fetchDebugBtn = el("button", "ghost", t("saDebugFetch"));
    fetchDebugBtn.type = "submit";
    debugForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const pid = cleanStr(postIdInput.value, 64);
      if (!pid) {
        notify("Enter a server Post ID.");
        return;
      }
      fetchDebugBtn.disabled = true;
      try {
        lastDebugExport = await apiFetch(`/api/admin/posts/${encodeURIComponent(pid)}/debug`);
        renderSuperAdminCard();
        notify("Exported redacted debug bundle.");
      } catch (err) {
        notify(cleanStr(err?.message || "Failed to export debug bundle.", 160));
      } finally {
        fetchDebugBtn.disabled = false;
      }
    });
    debugForm.append(postIdInput, fetchDebugBtn);
    debugBox.appendChild(debugForm);

    if (lastDebugExport) {
      const dActs = el("div", "row");
      const copyDbg = el("button", "ghost small", t("saDebugCopy"));
      copyDbg.type = "button";
      copyDbg.addEventListener("click", () => copyText(JSON.stringify(lastDebugExport, null, 2), copyDbg, "Debug JSON copied."));
      const dlDbg = el("button", "ghost small", t("saDebugDownload"));
      dlDbg.type = "button";
      dlDbg.addEventListener("click", () => downloadJsonFile(`post-debug-${lastDebugExport?.post?.id || "export"}.json`, lastDebugExport));
      dActs.append(copyDbg, dlDbg);
      const pre = el("pre", "ah-response-pre", JSON.stringify(lastDebugExport, null, 2));
      debugBox.append(dActs, pre);
    }
    frag.appendChild(debugBox);

    // 3. System Announcements publisher
    const annBox = el("div", "panel ah-card");
    annBox.appendChild(el("h3", "ah-card-title", t("saAnnCreateTitle")));
    const annForm = el("form", "ah-form");
    annForm.noValidate = true;

    const aRow = el("div", "cr-grid-2");
    const aTitleWrap = el("div", "field");
    const aTitleLbl = el("label", "flabel", t("saAnnTitle"));
    aTitleLbl.htmlFor = "omni-sa-ann-title";
    const aTitleInp = document.createElement("input");
    aTitleInp.id = "omni-sa-ann-title";
    aTitleInp.type = "text";
    aTitleInp.placeholder = "Scheduled maintenance window";
    aTitleWrap.append(aTitleLbl, aTitleInp);

    const aSevWrap = el("div", "field");
    const aSevLbl = el("label", "flabel", t("saAnnSeverity"));
    aSevLbl.htmlFor = "omni-sa-ann-sev";
    const aSevSel = document.createElement("select");
    aSevSel.id = "omni-sa-ann-sev";
    for (const s of ["info", "warning", "error"]) {
      const opt = document.createElement("option");
      opt.value = s;
      opt.textContent = s.toUpperCase();
      aSevSel.appendChild(opt);
    }
    aSevWrap.append(aSevLbl, aSevSel);
    aRow.append(aTitleWrap, aSevWrap);

    const aMsgWrap = el("div", "field");
    const aMsgLbl = el("label", "flabel", t("saAnnMessage"));
    aMsgLbl.htmlFor = "omni-sa-ann-msg";
    const aMsgInp = document.createElement("textarea");
    aMsgInp.id = "omni-sa-ann-msg";
    aMsgInp.rows = 2;
    aMsgInp.placeholder = "Share operational updates across all active workspaces.";
    aMsgWrap.append(aMsgLbl, aMsgInp);

    const aDisLbl = el("label", "dc-check");
    const aDisChk = document.createElement("input");
    aDisChk.type = "checkbox";
    aDisChk.checked = true;
    aDisLbl.append(aDisChk, el("span", "", t("saAnnDismissible")));

    const pubBtn = el("button", "btn", t("saAnnPublish"));
    pubBtn.type = "submit";
    annForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const title = cleanStr(aTitleInp.value, 140);
      const message = cleanStr(aMsgInp.value, 600);
      if (!title || !message) {
        notify("Enter both announcement title and message.");
        return;
      }
      pubBtn.disabled = true;
      try {
        await apiFetch("/api/announcements", {
          method: "POST",
          body: {
            title,
            message,
            severity: aSevSel.value,
            active: true,
            dismissible: aDisChk.checked,
          },
        });
        aTitleInp.value = "";
        aMsgInp.value = "";
        await loadAnnouncements();
        await loadAdminOverview();
        notify("System announcement published.");
      } catch (err) {
        notify(cleanStr(err?.message || "Could not publish announcement.", 160));
      } finally {
        pubBtn.disabled = false;
      }
    });
    annForm.append(aRow, aMsgWrap, aDisLbl, pubBtn);
    annBox.appendChild(annForm);

    if (adminAnnouncements.length) {
      const aList = el("div", "list");
      for (const a of adminAnnouncements) {
        const row = el("div", "item");
        const main = el("div", "main");
        main.append(
          el("div", "title", `${cleanStr(a.title, 120)} (${String(a.severity || "info").toUpperCase()})`),
          el("p", "desc", cleanStr(a.message, 320))
        );
        const acts = el("div", "acts");
        const delBtn = el("button", "ghost small danger-text", t("saAnnDelete"));
        delBtn.type = "button";
        delBtn.addEventListener("click", async () => {
          delBtn.disabled = true;
          try {
            await apiFetch(`/api/announcements/${encodeURIComponent(String(a.id))}`, { method: "DELETE" });
            await loadAnnouncements();
            await loadAdminOverview();
            notify("Announcement deleted.");
          } catch (err) {
            notify(cleanStr(err?.message || "Could not delete announcement.", 140));
            delBtn.disabled = false;
          }
        });
        acts.appendChild(delBtn);
        row.append(main, acts);
        aList.appendChild(row);
      }
      annBox.appendChild(aList);
    }
    frag.appendChild(annBox);
    card.replaceChildren(frag);
  }

  function renderAllSettingsCards() {
    renderI18nSettingsCard();
    renderNotifSettingsCard();
    renderWhiteLabelCard();
    renderSuperAdminCard();
  }

  /* ==========================================================================
     6. Boot & Lifecycle
     ========================================================================== */

  function refreshAllServerState() {
    if (!isSignedIn()) {
      clearEphemeralSecrets();
      notifications = [];
      unreadCount = 0;
      announcements = [];
      tenantBranding = null;
      isSuperAdmin = false;
      adminOverview = null;
      renderAnnouncementsBanner();
      updateHeaderControls();
      renderAllSettingsCards();
      return;
    }
    void loadNotifications();
    void loadNotificationPrefs();
    void loadAnnouncements();
    void loadWhiteLabelAndCapabilities();
  }

  function boot() {
    if (booted) return;
    if (typeof document === "undefined") return;
    booted = true;

    loadInitialPrefs();
    applyDomTranslations();
    mountHeaderControls();
    renderAllSettingsCards();
    renderAnnouncementsBanner();

    // Watch .app-header in case shell-chrome.js mounts .shell-header-actions after us
    const header = document.querySelector(".app-header");
    if (header && typeof MutationObserver === "function") {
      new MutationObserver(() => {
        if (!document.getElementById("omni-locale-btn") || !document.getElementById("omni-inbox-bell-btn")) {
          mountHeaderControls();
        }
      }).observe(header, { childList: true, subtree: true });
    }

    // Refresh Settings panels when #s-settings opens or auth state changes
    const settingsSec = document.getElementById("s-settings");
    if (settingsSec && typeof MutationObserver === "function") {
      new MutationObserver(() => {
        if (settingsSec.classList.contains("active")) {
          renderAllSettingsCards();
          if (isSignedIn()) refreshAllServerState();
        }
      }).observe(settingsSec, { attributes: true, attributeFilter: ["class", "data-signed-in"] });
    }

    if (isSignedIn()) {
      refreshAllServerState();
    }

    if (typeof window !== "undefined") {
      window.addEventListener("pagehide", clearEphemeralSecrets);
    }
  }

  window.OmniI18n = Object.freeze({
    init: boot,
    LOCALES,
    DICTIONARY,
    getLocale: () => currentLocale,
    getDirection: () => (LOCALE_MAP[currentLocale] || LOCALE_MAP.en).dir,
    isRtl: () => isRtlLocale(currentLocale),
    setLocale,
    getTimeFormat: () => currentTimeFormat,
    setTimeFormat,
    t,
    formatTime,
    formatDateTime,
    openNotifDrawer,
    openLocaleQuickDialog,
    loadNotifications,
    loadNotificationPrefs,
    saveNotificationPrefs,
    markNotificationRead,
    markAllNotificationsRead,
    loadAnnouncements,
    loadWhiteLabelAndCapabilities,
    loadAdminOverview,
    clearEphemeralSecrets,
  });

  if (typeof window !== "undefined") {
    window.addEventListener("omni:app-hooks-ready", () => {
      boot();
      refreshAllServerState();
    });
  }
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", boot, { once: true });
    } else {
      boot();
    }
  }
})();
