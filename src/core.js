/* ================================================================
   PasarGuard subscription page — shared core (all 10 designs).
   Data sources, in order:
     1. ?demo=1 (or file:// preview)  -> built-in mock data
     2. Jinja-embedded panel data     -> instant first paint,
        then a same-origin refresh from <base>/info (+ /usage)
     3. Same-origin endpoints         -> <base>/info, /apps,
        /links, /usage where <base> is this page's own URL path
        (the subscription URL, e.g. /sub/<token>)
   Nothing is sent anywhere except those same-origin endpoints.
   QR codes are generated locally (see qr.js). All panel-provided
   strings are inserted with textContent or escaped; URLs are
   scheme-checked before use.
   ================================================================ */
(function () {
  "use strict";

  /* ---------------- i18n ---------------- */
  var STRINGS = {
    fa: {
      support: "پشتیبانی", refresh: "به‌روزرسانی", retry: "تلاش دوباره",
      pageTitle: "اشتراک من",
      announceMore: "بیشتر", remaining: "باقی‌مانده", used: "مصرف‌شده",
      total: "حجم کل", daysLeft: "روز باقی‌مانده", expiry: "تاریخ انقضا",
      subLink: "لینک اشتراک", copy: "کپی", copied: "کپی شد ✓",
      copyFailed: "کپی انجام نشد؛ دستی کپی کنید.",
      subHint: "این لینک را در برنامهٔ خود وارد کنید تا همهٔ سرورها به‌صورت خودکار به‌روز شوند.",
      usageTitle: "نمودار مصرف", usageEmpty: "برای این بازه داده‌ای نیست",
      range1h: "۱ ساعت", range12h: "۱۲ ساعت", range24h: "۲۴ ساعت",
      range7d: "۷ روز", range30d: "۳۰ روز", range90d: "۹۰ روز",
      usageEmptyRange: "برای این بازه داده‌ای نیست",
      usageRangeTotal: "مصرف این بازه: {v}", appsTitle: "اتصال به سرویس",
      appsHint: "دستگاهت را انتخاب کن و اشتراک را به برنامه اضافه کن.",
      appsEmpty: "برنامه‌ای برای این سیستم‌عامل نیست.",
      configsTitle: "سرورها", configsEmpty: "سروری یافت نشد.",
      searchPlaceholder: "جستجو در سرورها…", importApp: "افزودن اشتراک به برنامه",
      copyAll: "کپی همه", showAllServers: "نمایش همهٔ سرورها ({n})",
      hideServers: "بستن لیست سرورها", manualGuide: "آموزش دستی",
      download: "دانلود برنامه", downloadConf: "دانلود .conf",
      qrTooLong: "این کانفیگ برای QR بیش از حد طولانی است؛ از دکمهٔ کپی استفاده کنید.",
      tabHome: "خانه", tabServers: "سرورها", tabApps: "برنامه‌ها",
      footerNote: "QR و همهٔ پردازش‌ها روی دستگاه شما انجام می‌شود.",
      unlimited: "نامحدود", never: "بدون انقضا", expired: "منقضی شده",
      day: "روز", today: "امروز", allPlatforms: "همه",
      status_active: "فعال", status_expired: "منقضی‌شده", status_limited: "اتمام حجم",
      status_disabled: "غیرفعال", status_on_hold: "در انتظار فعال‌سازی", status_unknown: "نامشخص",
      warnLowData: "حجم شما رو به اتمام است؛ برای تمدید با پشتیبانی در تماس باشید.",
      warnLowTime: "اشتراک شما به‌زودی منقضی می‌شود؛ برای تمدید اقدام کنید.",
      warnExpired: "اشتراک شما منقضی شده است؛ برای فعال‌سازی دوباره تمدید کنید.",
      warnLimited: "حجم اشتراک شما تمام شده است؛ برای ادامه تمدید کنید.",
      warnDisabled: "این اشتراک غیرفعال است؛ با پشتیبانی در تماس باشید.",
      warnOnHold: "اشتراک با اولین اتصال فعال می‌شود.",
      loadError: "دریافت اطلاعات اشتراک ممکن نشد. اتصال خود را بررسی و دوباره تلاش کنید.",
      demoNote: "حالت نمایشی", lastOnline: "آخرین اتصال",
      serversCount: "سرور", ofTotal: "از", percentRemaining: "درصد حجم باقی مانده است",
      chartLabel: "نمودار مصرف", appsCount: "برنامه",
      noteLabel: "یادداشت",
      deviceCapacity: "ظرفیت مجاز دستگاه", lastClient: "آخرین کلاینت",
      relMinute: "{n} دقیقه پیش", relHour: "{n} ساعت پیش",
      relYesterday: "دیروز", relDays: "{n} روز پیش", relWeeks: "{n} هفته پیش",
      onlineNow: "آنلاین", deviceUnit: "دستگاه",
      formatsTitle: "فرمت‌های اشتراک", downloadFormat: "دانلود",
      tutorial: "آموزش", recommended: "پیشنهادی",
      updateIntervalLabel: "به‌روزرسانی خودکار",
      everyHours: "هر {n} ساعت", everyHour: "هر ساعت",
      nextPlanLabel: "پلن بعدی", activationLabel: "مهلت فعال‌سازی",
      autoDeleteLabel: "حذف خودکار", autoDeleteDays: "{n} روز پس از انقضا",
      nextPlanTraffic: "حجم {v}", nextPlanDays: "{n} روز",
      nextPlanAddRemaining: "حجم باقی‌مانده اضافه می‌شود",
      preferredFormat: "فرمت پیشنهادی",
      guideStep1: "{app} را دانلود و نصب کن.",
      guideStep2: "دکمهٔ «افزودن اشتراک به برنامه» را بزن. اگر اضافه نشد، لینک اشتراک را کپی کن و در برنامه از بخش افزودن اشتراک، گزینهٔ وارد کردن از کلیپ‌بورد (Import from clipboard) را انتخاب کن.",
      guideStep3: "در برنامه، اشتراک را به‌روز کن (دکمهٔ Update یا آیکن تازه‌سازی کنار اشتراک).",
      guideStep4: "یک سرور از لیست انتخاب کن.",
      guideStep5: "دکمهٔ اتصال را بزن. اگر وصل نشد، یک سرور دیگر را امتحان کن.",
      guideTip: "نکته: اگر اتصال قطع شد یا سرورهای جدید آمدند، روزی یک بار اشتراک را در برنامه به‌روز کن.",
      copySubLink: "کپی لینک اشتراک"
    },
    en: {
      support: "Support", refresh: "Refresh", retry: "Retry",
      pageTitle: "My subscription",
      announceMore: "More", remaining: "Remaining", used: "Used",
      total: "Total", daysLeft: "Days left", expiry: "Expiry date",
      subLink: "Subscription link", copy: "Copy", copied: "Copied ✓",
      copyFailed: "Copy failed; please copy manually.",
      subHint: "Import this link into your app so every server stays up to date automatically.",
      usageTitle: "Usage chart", usageEmpty: "No data for this range",
      range1h: "1 hour", range12h: "12 hours", range24h: "24 hours",
      range7d: "7 days", range30d: "30 days", range90d: "90 days",
      usageEmptyRange: "No data for this range",
      usageRangeTotal: "Usage in this range: {v}", appsTitle: "Connect",
      appsHint: "Pick your device and add the subscription to the app.",
      appsEmpty: "No apps for this platform.",
      configsTitle: "Servers", configsEmpty: "No servers found.",
      searchPlaceholder: "Search servers…", importApp: "Add subscription to app",
      copyAll: "Copy all", showAllServers: "Show all servers ({n})",
      hideServers: "Hide server list", manualGuide: "Manual guide",
      download: "Download app", downloadConf: "Download .conf",
      qrTooLong: "This config is too long for a QR code; use the copy button instead.",
      tabHome: "Home", tabServers: "Servers", tabApps: "Apps",
      footerNote: "QR codes and all processing happen on your device.",
      unlimited: "Unlimited", never: "Never expires", expired: "Expired",
      day: "days", today: "Today", allPlatforms: "All",
      status_active: "Active", status_expired: "Expired", status_limited: "Data exhausted",
      status_disabled: "Disabled", status_on_hold: "On hold", status_unknown: "Unknown",
      warnLowData: "You are running low on data; contact support to renew.",
      warnLowTime: "Your subscription expires soon; renew to stay connected.",
      warnExpired: "Your subscription has expired; renew to reactivate it.",
      warnLimited: "Your data allowance is exhausted; renew to continue.",
      warnDisabled: "This subscription is disabled; please contact support.",
      warnOnHold: "The subscription activates on first connection.",
      loadError: "Could not load subscription info. Check your connection and try again.",
      demoNote: "Demo mode", lastOnline: "Last online",
      serversCount: "servers", ofTotal: "of", percentRemaining: "percent of data remaining",
      chartLabel: "Usage chart", appsCount: "apps",
      noteLabel: "Note",
      deviceCapacity: "Device capacity", lastClient: "Last client",
      relMinute: "{n} min ago", relMinutes: "{n} minutes ago",
      relHour: "{n} hour ago", relHours: "{n} hours ago",
      relYesterday: "Yesterday", relDays: "{n} days ago",
      relWeeks: "{n} weeks ago",
      onlineNow: "Online now", deviceUnit: "devices",
      formatsTitle: "Subscription formats", downloadFormat: "Download",
      tutorial: "Tutorial", recommended: "Recommended",
      updateIntervalLabel: "Auto-update",
      everyHours: "Every {n} hours", everyHour: "Every hour",
      nextPlanLabel: "Next plan", activationLabel: "Activation deadline",
      autoDeleteLabel: "Auto-delete", autoDeleteDays: "{n} days after expiry",
      nextPlanTraffic: "{v} data", nextPlanDays: "{n} days",
      nextPlanAddRemaining: "remaining traffic carries over",
      preferredFormat: "Preferred format",
      guideStep1: "Download and install {app}.",
      guideStep2: "Tap \u201cAdd subscription to app\u201d. If nothing is added, copy the subscription link and use Import from clipboard in the app\u2019s add-subscription menu.",
      guideStep3: "Update the subscription in the app (the Update button or refresh icon next to it).",
      guideStep4: "Pick a server from the list.",
      guideStep5: "Tap connect. If it does not connect, try another server.",
      guideTip: "Tip: if the connection drops or new servers arrive, update the subscription in the app once a day.",
      copySubLink: "Copy subscription link"
    }
  };
  var PLATFORM_LABELS = {
    fa: { android: "اندروید", ios: "آیفون", windows: "ویندوز",
          macos: "مک", linux: "لینوکس", other: "سایر" },
    en: { android: "Android", ios: "iPhone", windows: "Windows",
          macos: "macOS", linux: "Linux", other: "Other" }
  };
  function platformLabel(p) {
    return (PLATFORM_LABELS[lang] && PLATFORM_LABELS[lang][p]) ||
      PLATFORM_LABELS.en[p] || p;
  }
  var PLATFORM_ICONS = {
    android: '<rect x="6" y="8" width="12" height="10" rx="2"/><path d="M8 8l-1.6-2.6M16 8l1.6-2.6"/><path d="M9.5 21v-3M14.5 21v-3M9.8 12.5h.01M14.2 12.5h.01"/>',
    ios: '<path d="M12 7.5c.9-1.9 2.6-3 4.5-3 0 2-1 3.8-2.7 4.6-1.1.5-2.4.4-3.3-.2"/><path d="M15.8 8.2c2.4 0 4.2 1.8 4.2 4.4 0 4-2.9 8.4-4.9 8.4-1 0-1.6-.6-3.1-.6s-2 .6-3 .6c-2 0-5-4.6-5-8.6C4 9.8 5.9 8.2 8.2 8.2c1.3 0 2 .7 3.8.7s2.5-.7 3.8-.7Z"/>',
    windows: '<path d="M4 5.5 11 4.5v7H4ZM12.5 4.3 20 3.2v8.3h-7.5ZM4 13h7v7l-7-1ZM12.5 13H20v8.3l-7.5-1.1Z"/>',
    macos: '<rect x="4" y="5" width="16" height="11" rx="2"/><path d="M2.5 19.5h19"/>',
    linux: '<circle cx="12" cy="8" r="4.5"/><path d="M7 21c0-4 2.2-6.5 5-6.5S17 17 17 21"/><path d="M10.2 7.6h.01M13.8 7.6h.01"/>',
    other: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M9 9h.01M15 9h.01M9 15h6"/>'
  };

  /* ---------------- small helpers ---------------- */
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function pick(obj, keys) {
    if (!obj || typeof obj !== "object") return undefined;
    for (var i = 0; i < keys.length; i++)
      if (obj[keys[i]] !== undefined && obj[keys[i]] !== null && obj[keys[i]] !== "")
        return obj[keys[i]];
    return undefined;
  }
  function toNumber(v) {
    if (typeof v === "number") return isFinite(v) ? v : null;
    if (typeof v === "string" && v.trim() !== "") {
      var n = Number(v.replace(/,/g, ""));
      return isFinite(n) ? n : null;
    }
    return null;
  }
  /* Parse expiry given as unix seconds, unix ms, ISO string or
     "YYYY-MM-DD HH:mm:ss+00:00" (Python datetime str). */
  function parseDate(v) {
    if (v === undefined || v === null || v === "" || v === 0 || v === "0") return null;
    if (typeof v === "number" || /^[0-9]+(\.[0-9]+)?$/.test(String(v).trim())) {
      var n = Number(v);
      if (!isFinite(n) || n <= 0) return null;
      if (n < 1e11) n *= 1000;               // seconds -> ms
      var d1 = new Date(n);
      return isNaN(d1) ? null : d1;
    }
    var s = String(v).trim().replace(" ", "T");
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(s)) s += "Z";
    var d2 = new Date(s);
    return isNaN(d2) ? null : d2;
  }
  /* Allow http(s) and known app-import schemes; block scriptable ones. */
  function safeUrl(url, allowAppSchemes) {
    if (!url) return "";
    var s = String(url).trim();
    var m = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(s);
    if (!m) return s.indexOf("//") === 0 ? "https:" + s : s;  // relative
    var scheme = m[1].toLowerCase();
    if (scheme === "https" || scheme === "http") return s;
    if (allowAppSchemes &&
        ["javascript", "data", "vbscript", "file", "blob", "about"].indexOf(scheme) === -1)
      return s;
    return "";
  }
  /* Support link must be complete: reject bare https://t.me/ etc. */
  function completeSupportUrl(url) {
    var s = safeUrl(url, false);
    if (!s) return "";
    try {
      var u = new URL(s, location.origin);
      var host = u.hostname.toLowerCase();
      var path = u.pathname.replace(/\/+$/, "");
      if ((host === "t.me" || host === "telegram.me" ||
           host === "telegram.org") && !path) return "";
      if (!host) return "";
      return s;
    } catch (e) { return ""; }
  }
  function safeIconUrl(url) {
    if (!url) return "";
    var s = String(url).trim();
    if (/^data:image\/(png|jpe?g|webp|gif|svg\+xml);/i.test(s)) return s;
    return safeUrl(s, false);
  }

  /* ---------------- state ---------------- */
  var params = new URLSearchParams(location.search);
  var isDemo = !!params.get("demo") || location.protocol === "file:";
  var demoUnlimited = params.get("demo") === "unlimited";
  var lang = "fa";
  try {
    lang = localStorage.getItem("pg-lang") ||
      (params.get("lang") === "en" ? "en" : "fa");
  } catch (e) { /* private mode */ }
  if (lang !== "fa" && lang !== "en") lang = "fa";
  var mode = (typeof THEME_META !== "undefined" && THEME_META.defaultMode) || "dark";
  try {
    var savedMode = localStorage.getItem("pg-mode");
    if (savedMode && THEME_META.modes.indexOf(savedMode) !== -1) mode = savedMode;
  } catch (e) { /* ignore */ }

  var state = {
    username: "", status: "unknown", used: null, limit: null,
    expire: null, onlineAt: null, subUrl: "", announce: "",
    announceUrl: "", supportUrl: "", links: [], apps: [], usage: [],
    note: "", lastClient: "", statusEmoji: "",
    profileTitle: "", updateInterval: null, hwidLimit: null,
    hwidLimitSet: false,
    deviceCount: null, nextPlan: null, activationDeadline: null,
    autoDelete: null, formatsEnabled: null
  };
  var panelAppsLoaded = false;
  /* Panel /usage periods (PasarGuard Period enum: minute/hour/day/month).
     1h uses minute buckets (recorded every 10 min), 12h/24h hourly,
     7d/30d/90d daily. */
  var USAGE_RANGES = [
    { id: "1h", period: "minute", ms: 36e5, points: 6 },
    { id: "12h", period: "hour", ms: 12 * 36e5, points: 12 },
    { id: "24h", period: "hour", ms: 24 * 36e5, points: 24 },
    { id: "7d", period: "day", ms: 7 * 864e5, points: 7 },
    { id: "30d", period: "day", ms: 30 * 864e5, points: 30 },
    { id: "90d", period: "day", ms: 90 * 864e5, points: 90 }
  ];
  function usageRangeDef(id) {
    for (var i = 0; i < USAGE_RANGES.length; i++)
      if (USAGE_RANGES[i].id === id) return USAGE_RANGES[i];
    return USAGE_RANGES[2];
  }
  var usageRange = "24h";
  var usageCache = {};               // range -> points (panel /usage)
  var usageLoaded = {};              // range -> fetch completed (data or empty)
  var usagePending = {};             // range -> in-flight promise
  var usageShownRange = null;        // range whose points are on screen
  var configsExpanded = false;
  /* Each theme has its own navigation model (v4):
     scroll = single page (bento), segmented = top tabs (aurora),
     detail = list rows open detail sheets (midnight),
     tabbar = floating bottom bar (liquid), spy = scroll-spy chips (ocean),
     stack = wallet card stack (jade), textnav = editorial links (minimal),
     accordion = collapsible sections (graphite),
     sheet = bottom sheets from home rows (sage), pill = pill nav (indigo) */
  var NAV_MODES = { bento: "scroll", aurora: "segmented", midnight: "detail",
    liquid: "tabbar", neon: "spy", royal: "stack", minimal: "textnav",
    rgb: "accordion", nature: "sheet", orbit: "pill" };
  var navMode = NAV_MODES[(typeof THEME_META !== "undefined" && THEME_META.slug) || ""] || "scroll";
  var osFilter = null;      // null = auto (detected OS if present)
  var qrCurrentText = "";

  function t(key) { return (STRINGS[lang] && STRINGS[lang][key]) || STRINGS.en[key] || key; }
  function fmtNum(n) {
    try { return new Intl.NumberFormat(lang === "fa" ? "fa-IR" : "en-US").format(n); }
    catch (e) { return String(n); }
  }
  function fmtBytes(bytes) {
    if (bytes === null || bytes === undefined || !isFinite(bytes)) return "–";
    var units = lang === "fa"
      ? ["بایت", "KB", "MB", "GB", "TB", "PB"]
      : ["B", "KB", "MB", "GB", "TB", "PB"];
    var v = Math.max(0, bytes), i = 0;
    while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
    var text = v >= 100 || i === 0 ? String(Math.round(v)) : v.toFixed(v >= 10 ? 1 : 2);
    if (lang === "fa") text = text.replace(/[0-9]/g, function (d) { return "۰۱۲۳۴۵۶۷۸۹"[d]; }).replace(".", "٫");
    return text + " " + units[i];
  }
  function fmtDate(date) {
    if (!date) return t("never");
    try {
      return new Intl.DateTimeFormat(lang === "fa" ? "fa-IR" : "en-GB",
        { year: "numeric", month: "long", day: "numeric" }).format(date);
    } catch (e) { return date.toISOString().slice(0, 10); }
  }
  function fmtDateShort(date) {
    try {
      return new Intl.DateTimeFormat(lang === "fa" ? "fa-IR" : "en-GB",
        { month: "short", day: "numeric" }).format(date);
    } catch (e) { return ""; }
  }
  /* "2 hours ago" / «۲ ساعت پیش» for recent moments; a plain date
     once it is a month or more old. */
  function fmtRelative(date) {
    if (!date) return "";
    var diff = Date.now() - date.getTime();
    if (diff < 0) return t("today");
    var minutes = Math.floor(diff / 6e4);
    if (minutes < 60) {
      var m = Math.max(1, minutes);
      return t(lang === "en" && m > 1 ? "relMinutes" : "relMinute")
        .replace("{n}", fmtNum(m));
    }
    var hours = Math.floor(diff / 36e5);
    var startOfDay = function (d) {
      var x = new Date(d); x.setHours(0, 0, 0, 0); return x.getTime();
    };
    var days = Math.round((startOfDay(Date.now()) - startOfDay(date)) / 864e5);
    /* calendar yesterday reads better than "18 hours ago" in the morning */
    if (days === 1 && hours >= 12) return t("relYesterday");
    if (hours < 24)
      return t(lang === "en" && hours > 1 ? "relHours" : "relHour")
        .replace("{n}", fmtNum(hours));
    if (days <= 0) return t("today");
    if (days === 1) return t("relYesterday");
    if (days < 7) return t("relDays").replace("{n}", fmtNum(days));
    if (days < 30)
      return t("relWeeks").replace("{n}", fmtNum(Math.floor(days / 7)));
    return fmtDate(date);
  }


  /* ---------------- built-in app catalog ----------------
     Shown when the panel provides no apps; merged after panel apps
     otherwise (panel entries win on name+platform). Import schemes:
     happ/streisand/hiddify take the raw subscription URL in the path;
     query-style schemes take it URL-encoded; Shadowrocket/FoXray take
     it base64-encoded. Placeholders: {url} encoded, {url_raw} raw,
     {url_b64} base64, {name} encoded profile name. */
  var DEFAULT_APPS = [
    /* Android */
    { name: "v2rayNG", platform: "android", iconKey: "v2rayng", recommended: true,
      descFa: "اندروید · کلاینت Xray", descEn: "Android · Xray client",
      importUrl: "v2rayng://install-sub?url={url}&name={name}",
      downloadUrl: "https://github.com/2dust/v2rayNG/releases" },
    { name: "Happ", platform: "android", iconKey: "happ",
      descFa: "اندروید · ساده و سریع", descEn: "Android · simple & fast",
      importUrl: "happ://add/{url_raw}",
      downloadUrl: "https://play.google.com/store/apps/details?id=com.happproxy" },
    { name: "Hiddify", platform: "android", iconKey: "hiddify",
      descFa: "اندروید · sing-box", descEn: "Android · sing-box",
      importUrl: "hiddify://import/{url_raw}#{name}",
      downloadUrl: "https://play.google.com/store/apps/details?id=app.hiddify.com" },
    { name: "sing-box", platform: "android", iconKey: "singbox",
      descFa: "اندروید · SFA", descEn: "Android · SFA",
      importUrl: "sing-box://import-remote-profile?url={url}#{name}",
      downloadUrl: "https://play.google.com/store/apps/details?id=io.nekohasekai.sfa" },
    { name: "NekoBox", platform: "android", iconKey: "nekobox",
      descFa: "اندروید · sing-box", descEn: "Android · sing-box",
      importUrl: "nekobox://install-sub?url={url}&name={name}",
      downloadUrl: "https://github.com/MatsuriDayo/NekoBoxForAndroid/releases" },
    /* iOS */
    { name: "Streisand", platform: "ios", iconKey: "streisand", recommended: true,
      descFa: "آیفون · Xray و sing-box", descEn: "iPhone · Xray & sing-box",
      importUrl: "streisand://import/{url_raw}#{name}",
      downloadUrl: "https://apps.apple.com/app/streisand/id6450534064" },
    { name: "Happ", platform: "ios", iconKey: "happ",
      descFa: "آیفون · ساده و سریع", descEn: "iPhone · simple & fast",
      importUrl: "happ://add/{url_raw}",
      downloadUrl: "https://apps.apple.com/app/happ-proxy-utility/id6504287215" },
    { name: "sing-box", platform: "ios", iconKey: "singbox",
      descFa: "آیفون · SFI", descEn: "iPhone · SFI",
      importUrl: "sing-box://import-remote-profile?url={url}#{name}",
      downloadUrl: "https://apps.apple.com/app/sing-box-vt/id6673731168" },
    { name: "FoXray", platform: "ios", iconKey: "", color: "#f97316",
      descFa: "آیفون · Xray", descEn: "iPhone · Xray",
      importUrl: "foxray://yiguo.dev/sub/add/?url={url_b64}#{name}",
      downloadUrl: "https://apps.apple.com/app/foxray/id6448898396" },
    { name: "Shadowrocket", platform: "ios", iconKey: "shadowrocket",
      descFa: "آیفون · پولی", descEn: "iPhone · paid",
      importUrl: "sub://{url_b64}",
      downloadUrl: "https://apps.apple.com/app/shadowrocket/id932747118" },
    { name: "V2Box", platform: "ios", iconKey: "v2box",
      descFa: "آیفون · Xray", descEn: "iPhone · Xray",
      importUrl: "v2box://install-sub?url={url}&name={name}",
      downloadUrl: "https://apps.apple.com/app/v2box-v2ray-client/id6446814690" },
    /* Windows */
    { name: "v2rayN", platform: "windows", iconKey: "v2rayn", recommended: true,
      descFa: "ویندوز · کلاینت Xray", descEn: "Windows · Xray client",
      importUrl: "v2rayn://install-sub?url={url}&name={name}",
      downloadUrl: "https://github.com/2dust/v2rayN/releases" },
    { name: "Hiddify", platform: "windows", iconKey: "hiddify",
      descFa: "ویندوز · sing-box", descEn: "Windows · sing-box",
      importUrl: "hiddify://import/{url_raw}#{name}",
      downloadUrl: "https://github.com/hiddify/hiddify-app/releases" },
    { name: "NekoRay", platform: "windows", iconKey: "nekoray",
      descFa: "ویندوز · sing-box", descEn: "Windows · sing-box",
      importUrl: "sn://subscription?url={url}&name={name}",
      downloadUrl: "https://github.com/MatsuriDayo/nekoray/releases" },
    /* macOS */
    { name: "Streisand", platform: "macos", iconKey: "streisand", recommended: true,
      descFa: "مک · Xray و sing-box", descEn: "Mac · Xray & sing-box",
      importUrl: "streisand://import/{url_raw}#{name}",
      downloadUrl: "https://apps.apple.com/app/streisand/id6450534064" },
    { name: "Hiddify", platform: "macos", iconKey: "hiddify",
      descFa: "مک · sing-box", descEn: "Mac · sing-box",
      importUrl: "hiddify://import/{url_raw}#{name}",
      downloadUrl: "https://github.com/hiddify/hiddify-app/releases" },
    { name: "sing-box", platform: "macos", iconKey: "singbox",
      descFa: "مک · SFM", descEn: "Mac · SFM",
      importUrl: "sing-box://import-remote-profile?url={url}#{name}",
      downloadUrl: "https://apps.apple.com/app/sing-box-vt/id6673731168" },
    { name: "FoXray", platform: "macos", iconKey: "", color: "#f97316",
      descFa: "مک · Xray", descEn: "Mac · Xray",
      importUrl: "foxray://yiguo.dev/sub/add/?url={url_b64}#{name}",
      downloadUrl: "https://apps.apple.com/app/foxray/id6448898396" }
  ];
  function iconForApp(app) {
    /* Embedded official icon first (no external request); the
       panel-provided icon URL is only a fallback. */
    var icons = (typeof PG_ASSETS !== "undefined" && PG_ASSETS.icons) || {};
    if (app.iconKey && icons[app.iconKey]) return icons[app.iconKey];
    var key = String(app.name || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    if (icons[key]) return icons[key];
    return app.icon || "";
  }
  function withDefaultApps() {
    var seen = {};
    state.apps.forEach(function (a) {
      seen[a.name.toLowerCase() + "|" + a.platform] = true;
    });
    DEFAULT_APPS.forEach(function (a) {
      if (!seen[a.name.toLowerCase() + "|" + a.platform])
        state.apps.push({
          name: a.name, platform: a.platform, description: "",
          descFa: a.descFa, descEn: a.descEn, iconKey: a.iconKey,
          color: a.color || "", importUrl: a.importUrl,
          recommended: !!a.recommended, fromPanel: false,
          downloadUrl: a.downloadUrl, icon: ""
        });
    });
  }

  /* Turn a raw User-Agent into a friendly app name (+ version).
     Panel does not expose last client in /info yet; this wires the
     row defensively for when/if it does (client updates store
     user_agent server-side). */
  function friendlyClient(raw) {
    var ua = String(raw || "").trim();
    if (!ua) return "";
    var known = [
      [/v2rayng/i, "v2rayNG"], [/v2rayn/i, "v2rayN"], [/happ/i, "Happ"],
      [/hiddify/i, "Hiddify"], [/streisand/i, "Streisand"],
      [/shadowrocket/i, "Shadowrocket"], [/foxray/i, "FoXray"],
      [/nekobox/i, "NekoBox"], [/nekoray/i, "NekoRay"],
      [/sing-box|sfa|sfi|sfm/i, "sing-box"], [/v2box/i, "V2Box"],
      [/onexray/i, "OneXray"], [/karing/i, "Karing"],
      [/clash[\s_-]?verge/i, "Clash Verge"],
      [/clash[\s_-]?meta|mihomo/i, "Clash Meta"], [/clash/i, "Clash"],
      [/flclash/i, "FlClash"], [/stash/i, "Stash"], [/surge/i, "Surge"],
      [/quantumult/i, "Quantumult X"], [/loon/i, "Loon"],
      [/outline/i, "Outline"], [/wireguard/i, "WireGuard"],
      [/throne/i, "Throne"], [/husi/i, "Husi"], [/exclave/i, "Exclave"]
    ];
    var name = "";
    for (var i = 0; i < known.length; i++)
      if (known[i][0].test(ua)) { name = known[i][1]; break; }
    var ver = /(?:^|[\s/(_-])v?(\d+\.\d+(?:\.\d+)?)/.exec(ua);
    if (name) return ver ? name + " " + ver[1] : name;
    var first = ua.split(/[\s/(]/)[0].trim();
    return first.length > 28 ? first.slice(0, 28) + "…" : first;
  }

  /* ---------------- normalization (defensive) ---------------- */
  function normalizeStatus(raw) {
    var s = String(raw || "").toLowerCase();
    if (s.indexOf(".") !== -1) s = s.split(".").pop();   // "UserStatus.active"
    s = s.replace(/[\s-]+/g, "_");
    if (["active", "expired", "limited", "disabled", "on_hold"].indexOf(s) !== -1) return s;
    if (s === "hold" || s === "onhold") return "on_hold";
    if (s === "enable" || s === "enabled") return "active";
    return "unknown";
  }
  function normalizeUser(u) {
    if (!u || typeof u !== "object") return;
    var username = pick(u, ["username", "name", "user_name", "email"]);
    if (username !== undefined) state.username = String(username);
    var status = pick(u, ["status", "state"]);
    if (status !== undefined) state.status = normalizeStatus(status);
    var used = toNumber(pick(u, ["used_traffic", "data_used", "used", "traffic_used", "usage"]));
    if (used !== null) state.used = used;
    var limitRaw = pick(u, ["data_limit", "traffic_limit", "limit", "total", "data_total"]);
    if (limitRaw !== undefined) {
      var limit = toNumber(limitRaw);
      state.limit = (limit === null || limit <= 0) ? null : limit;  // 0/null = unlimited
    }
    var expire = parseDate(pick(u, ["expire", "expire_date", "expiry", "expires_at", "expiration"]));
    if (expire) state.expire = expire;
    var online = parseDate(pick(u, ["online_at", "last_online", "online"]));
    if (online) state.onlineAt = online;
    var sub = pick(u, ["subscription_url", "sub_url", "subscription_link", "url"]);
    if (sub) state.subUrl = safeUrl(sub, false) || state.subUrl;
    var support = pick(u, ["support_url", "supportUrl", "support"]);
    if (support) state.supportUrl = completeSupportUrl(support) || state.supportUrl;
    var emoji = pick(u, ["status_emoji", "emoji", "status_icon"]);
    if (emoji) state.statusEmoji = String(emoji).trim();
    var profileTitle = pick(u, ["profile_title", "profileTitle", "title"]);
    if (!profileTitle && u.admin && typeof u.admin === "object")
      profileTitle = pick(u.admin, ["profile_title", "profileTitle"]);
    if (profileTitle && String(profileTitle).trim() &&
        String(profileTitle).trim().toLowerCase() !== "subscription")
      state.profileTitle = String(profileTitle).trim();
    if (!state.supportUrl && u.admin && typeof u.admin === "object") {
      var adminSupport = pick(u.admin, ["support_url", "supportUrl"]);
      if (adminSupport) state.supportUrl = completeSupportUrl(adminSupport);
    }
    var interval = toNumber(pick(u, ["update_interval", "updateInterval",
      "update_interval_hours", "profile_update_interval", "auto_update_hours"]));
    if (interval !== null && interval > 0) state.updateInterval = interval;
    /* --- extra user fields the panel may provide --- */
    var note = pick(u, ["note", "notes", "comment", "description", "remark"]);
    if (note !== undefined) {
      var nextNote = String(note).trim();
      /* The panel may strip the per-user note from /info even though
         Jinja embedded it in the page. An empty/whitespace refresh
         value must never erase that embedded note. */
      if (nextNote) state.note = nextNote;
    }
    if (Object.prototype.hasOwnProperty.call(u, "hwid_limit") ||
        Object.prototype.hasOwnProperty.call(u, "hwidLimit")) {
      var hwidRaw = ("hwid_limit" in u) ? u.hwid_limit : u.hwidLimit;
      if (hwidRaw !== null && hwidRaw !== undefined && hwidRaw !== "") {
        var hwidLimit = toNumber(hwidRaw);
        if (hwidLimit !== null) {
          state.hwidLimitSet = true;   // 0 = explicitly unlimited
          state.hwidLimit = hwidLimit > 0 ? hwidLimit : null;
        }
      }
    }
    var clientRaw = pick(u, ["last_client", "lastClient", "client",
      "user_agent", "last_user_agent", "sub_user_agent", "client_name"]);
    if (!clientRaw) {
      var upd = pick(u, ["last_update", "client_update", "sub_update",
        "last_client_update", "subscription_update"]);
      if (Array.isArray(upd)) upd = upd[0];
      if (!upd && Array.isArray(u.updates)) upd = u.updates[0];
      if (upd && typeof upd === "object")
        clientRaw = pick(upd, ["user_agent", "client", "name", "app"]);
    }
    if (clientRaw) state.lastClient = friendlyClient(String(clientRaw));
    var deviceCount = toNumber(pick(u, ["registered_devices", "hwid_count",
      "device_count", "devices", "registered_device_count"]));
    if (deviceCount !== null && deviceCount >= 0) state.deviceCount = deviceCount;
    var nextPlan = pick(u, ["next_plan", "nextPlan", "next_package"]);
    if (nextPlan !== undefined && nextPlan !== null && nextPlan !== "")
      state.nextPlan = nextPlan;
    var activation = parseDate(pick(u, ["activation_deadline",
      "on_hold_timeout", "on_hold_deadline", "activate_before"]));
    if (activation) state.activationDeadline = activation;
    var autoDeleteRaw = pick(u, ["auto_delete_in_days", "auto_delete_days",
      "delete_after_days", "auto_delete", "delete_after"]);
    if (autoDeleteRaw !== undefined && autoDeleteRaw !== null && autoDeleteRaw !== "") {
      var adNum = toNumber(autoDeleteRaw);
      var adDate = (adNum === null || adNum > 3650) ? parseDate(autoDeleteRaw) : null;
      state.autoDelete = adDate ? { date: adDate }
        : (adNum !== null && adNum > 0 ? { days: adNum } : state.autoDelete);
    }
    normalizeFormatsEnabled(u);
  }
  function normalizeFormatsEnabled(obj) {
    if (!obj || typeof obj !== "object") return;
    var raw = pick(obj, ["manual_sub_request", "formats", "enabled_formats",
      "subscription_formats"]);
    if (!raw) return;
    var enabled = {};
    if (Array.isArray(raw)) raw.forEach(function (f) { enabled[String(f)] = true; });
    else if (typeof raw === "object")
      Object.keys(raw).forEach(function (k) { if (raw[k]) enabled[k] = true; });
    if (Object.keys(enabled).length) state.formatsEnabled = enabled;
  }
  function normalizeAnnounce(obj) {
    if (!obj || typeof obj !== "object") return;
    var a = pick(obj, ["announce", "announcement", "notice", "message"]);
    if (a !== undefined) state.announce = String(a).trim();
    var au = pick(obj, ["announce_url", "announcement_url", "announcement_link", "notice_url"]);
    if (au) state.announceUrl = safeUrl(au, false);
    var support = pick(obj, ["support_url", "supportUrl"]);
    if (support) state.supportUrl = completeSupportUrl(support) || state.supportUrl;
    var pt = pick(obj, ["profile_title", "profileTitle"]);
    if (pt && String(pt).trim() &&
        String(pt).trim().toLowerCase() !== "subscription")
      state.profileTitle = String(pt).trim();
    var interval = toNumber(pick(obj, ["update_interval", "updateInterval",
      "update_interval_hours", "profile_update_interval"]));
    if (interval !== null && interval > 0) state.updateInterval = interval;
    normalizeFormatsEnabled(obj);
  }
  function parseConfigLink(raw) {
    var s = String(raw || "").trim();
    if (!s) return null;
    var protocol = "config", remark = "", host = "";
    if (/^\[Interface\]/i.test(s)) {
      return { raw: s, protocol: "wireguard", remark: "WireGuard", host: "" };
    }
    var schemeMatch = /^([a-zA-Z][a-zA-Z0-9+.-]*):\/\//.exec(s);
    if (schemeMatch) protocol = schemeMatch[1].toLowerCase();
    var hashIdx = s.indexOf("#");
    if (hashIdx !== -1) {
      try { remark = decodeURIComponent(s.slice(hashIdx + 1)); }
      catch (e) { remark = s.slice(hashIdx + 1); }
    }
    if (protocol === "vmess") {
      try {
        var b64 = s.slice("vmess://".length).split("#")[0].replace(/-/g, "+").replace(/_/g, "/");
        while (b64.length % 4) b64 += "=";
        var json = JSON.parse(decodeURIComponent(escape(atob(b64))));
        if (!remark && json.ps) remark = String(json.ps);
        if (json.add) host = String(json.add) + (json.port ? ":" + json.port : "");
      } catch (e) { /* keep defaults */ }
    } else {
      var hostMatch = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\/(?:[^@/?#]*@)?([^/?#]+)/.exec(s);
      if (hostMatch) {
        try { host = decodeURIComponent(hostMatch[1]); } catch (e) { host = hostMatch[1]; }
      }
    }
    if (!remark) remark = host || protocol.toUpperCase();
    return { raw: s, protocol: protocol, remark: remark, host: host };
  }
  function normalizeLinks(data) {
    var list = null;
    if (Array.isArray(data)) list = data;
    else if (data && typeof data === "object")
      list = pick(data, ["links", "configs", "configurations", "servers"]) || null;
    else if (typeof data === "string") list = decodeLinksText(data);
    if (!Array.isArray(list)) return false;
    var parsed = [];
    list.forEach(function (item) {
      var raw = null;
      if (typeof item === "string") raw = item;
      else if (item && typeof item === "object")
        raw = pick(item, ["link", "url", "config", "uri", "value"]);
      var cfg = raw ? parseConfigLink(raw) : null;
      if (cfg) {
        if (item && typeof item === "object") {
          var name = pick(item, ["remark", "name", "title"]);
          if (name) cfg.remark = String(name);
        }
        parsed.push(cfg);
      }
    });
    if (parsed.length) { state.links = parsed; return true; }
    return false;
  }
  function decodeLinksText(text) {
    var s = String(text || "").trim();
    if (!s) return [];
    if (s.indexOf("://") === -1) {
      try {
        var decoded = decodeURIComponent(escape(atob(s.replace(/\s/g, ""))));
        if (decoded.indexOf("://") !== -1) s = decoded;
      } catch (e) { /* not base64 */ }
    }
    return s.split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
  }
  function normalizePlatform(raw) {
    var s = String(raw || "").toLowerCase();
    if (s.indexOf("android") !== -1) return "android";
    if (s.indexOf("ios") !== -1 || s.indexOf("iphone") !== -1 || s.indexOf("ipad") !== -1) return "ios";
    if (s.indexOf("win") !== -1) return "windows";
    if (s.indexOf("mac") !== -1 || s.indexOf("osx") !== -1 || s.indexOf("darwin") !== -1) return "macos";
    if (s.indexOf("linux") !== -1) return "linux";
    return s ? "other" : "";
  }
  function normalizeApps(data) {
    var list = null;
    if (Array.isArray(data)) list = data;
    else if (data && typeof data === "object")
      list = pick(data, ["applications", "apps", "clients"]) || null;
    if (!Array.isArray(list)) return false;
    var apps = [];
    list.forEach(function (item) {
      if (!item || typeof item !== "object") return;
      var name = pick(item, ["name", "title", "app_name"]);
      if (!name) return;
      var descRaw = pick(item, ["description", "desc", "subtitle"]);
      var descFa = "", descEn = "", description = "";
      if (descRaw && typeof descRaw === "object") {
        descFa = String(pick(descRaw, ["fa", "fa-IR", "persian"]) || "");
        descEn = String(pick(descRaw, ["en", "en-US", "english"]) || "");
        description = descFa || descEn;
      } else description = String(descRaw || "");
      var downloadUrl = safeUrl(pick(item, ["download_url", "downloadUrl",
        "download_link", "store_url", "link"]), false);
      var dlLinks = pick(item, ["download_links", "downloadLinks", "downloads"]);
      if (!downloadUrl && Array.isArray(dlLinks) && dlLinks.length) {
        var chosen = dlLinks.filter(function (d) {
          return d && String(d.language || "").toLowerCase().indexOf(lang) === 0;
        })[0] || dlLinks[0];
        if (chosen) downloadUrl = safeUrl(
          typeof chosen === "string" ? chosen
            : pick(chosen, ["url", "link", "href"]), false);
      }
      var tutorialRaw = pick(item, ["tutorial_url", "tutorialUrl",
        "tutorial_link", "youtube_url", "video_url", "tutorial"]);
      var tutorialUrl = "", tutorialText = "";
      if (tutorialRaw && typeof tutorialRaw === "object") {
        tutorialUrl = safeUrl(pick(tutorialRaw,
          ["url", "link", "youtube_url", "video_url"]), false);
        tutorialText = String(pick(tutorialRaw,
          ["markdown", "text", "content", "body"]) || "");
      } else if (tutorialRaw) {
        var tStr = String(tutorialRaw).trim();
        if (/^https?:\/\//i.test(tStr)) tutorialUrl = safeUrl(tStr, false);
        else tutorialText = tStr;
      }
      var tutorialMd = pick(item, ["tutorial_markdown", "tutorial_text",
        "guide_markdown", "guide"]);
      if (tutorialMd && !tutorialText) tutorialText = String(tutorialMd);
      apps.push({
        name: String(name),
        platform: normalizePlatform(pick(item, ["platform", "os", "system"])),
        description: description, descFa: descFa, descEn: descEn,
        importUrl: String(pick(item, ["import_url", "importUrl", "import_link", "url_scheme", "scheme"]) || ""),
        downloadUrl: downloadUrl,
        icon: safeIconUrl(pick(item, ["icon_url", "iconUrl", "icon", "logo", "image"])),
        tutorialUrl: tutorialUrl, tutorialText: tutorialText,
        preferredFormat: String(pick(item, ["preferred_format",
          "preferredFormat", "format", "subscription_format"]) || ""),
        recommended: !!(item.recommended || item.is_recommended), fromPanel: true
      });
    });
    if (apps.length) { state.apps = apps; panelAppsLoaded = true; return true; }
    return false;
  }
  function parseUsage(data) {
    var points = [];
    function addPoint(when, value) {
      var d = parseDate(when), v = toNumber(value);
      if (d && v !== null) points.push({ t: d.getTime(), v: v });
    }
    if (data && typeof data === "object" && !Array.isArray(data) &&
        data.stats && typeof data.stats === "object") {
      /* PasarGuard /usage: stats keyed by node id, sum across nodes */
      var byTime = {};
      Object.keys(data.stats).forEach(function (nodeId) {
        var series = data.stats[nodeId];
        if (!Array.isArray(series)) return;
        series.forEach(function (item) {
          if (!item || typeof item !== "object") return;
          var d = parseDate(pick(item, ["period_start", "date", "time",
            "timestamp", "created_at"]));
          var v = toNumber(pick(item, ["total_traffic", "used_traffic",
            "usage", "used", "value", "bytes", "traffic"]));
          if (d && v !== null) byTime[d.getTime()] = (byTime[d.getTime()] || 0) + v;
        });
      });
      Object.keys(byTime).forEach(function (t) {
        points.push({ t: Number(t), v: byTime[t] });
      });
    } else {
      var list = null;
      if (Array.isArray(data)) list = data;
      else if (data && typeof data === "object") {
        list = pick(data, ["usage", "data", "series", "days", "history"]) || null;
        if (!list) {
          list = Object.keys(data).filter(function (k) { return /^\d{4}-\d{2}-\d{2}/.test(k); })
            .map(function (k) { return { date: k, used_traffic: data[k] }; });
        }
      }
      if (Array.isArray(list)) list.forEach(function (item) {
        if (!item || typeof item !== "object") return;
        addPoint(pick(item, ["period_start", "date", "day", "time",
          "timestamp", "created_at"]),
          pick(item, ["total_traffic", "used_traffic", "usage", "used",
            "value", "bytes", "traffic"]));
      });
    }
    points.sort(function (a, b) { return a.t - b.t; });
    return points.length >= 2 ? points.slice(-120) : [];
  }
  function normalizeUsage(data) {
    var points = parseUsage(data);
    if (points.length >= 2) {
      state.usage = points;
      usageShownRange = usageRange;
      usageCache[usageRange] = points;
      usageLoaded[usageRange] = true;
      return true;
    }
    return false;
  }
  function usageUrl(range) {
    var def = usageRangeDef(range), now = new Date();
    var start = new Date(now.getTime() - def.ms);
    return subBase() + "/usage?period=" + def.period +
      "&start=" + encodeURIComponent(start.toISOString()) +
      "&end=" + encodeURIComponent(now.toISOString());
  }
  /* Stale-while-revalidate: never clear the chart that is on screen
     while a fetch is in flight. The empty message may only appear
     after a completed fetch for that range returned no data; a
     failed fetch keeps the previous chart. */
  function fetchUsage(range, force) {
    if (isDemo) { loadDemoUsage(range); return Promise.resolve(true); }
    if (usageCache[range] && !force) {
      if (usageRange === range) {
        state.usage = usageCache[range];
        usageShownRange = range;
      }
      return Promise.resolve(true);
    }
    if (usagePending[range]) return usagePending[range];
    var job = fetchJson(usageUrl(range)).then(function (d) {
      var points = parseUsage(d);
      usageLoaded[range] = true;
      if (points.length >= 2) usageCache[range] = points;
      else delete usageCache[range];
      if (usageRange === range) {
        state.usage = points;
        usageShownRange = range;
      }
      return points.length >= 2;
    }).catch(function () {
      /* failed fetch: previous chart stays (points branch wins);
         with nothing on screen the empty message may show */
      usageLoaded[range] = true;
      return false;
    });
    usagePending[range] = job;
    job.then(function () { delete usagePending[range]; });
    return job;
  }

  function loadDemoUsage(range) {
    var GB = 1024 * 1024 * 1024, now = Date.now(), usage = [];
    var def = usageRangeDef(range), step = def.ms / def.points;
    var base = def.period === "day" ? 0.9 : def.period === "hour" ? 0.09 : 0.02;
    for (var i = def.points - 1; i >= 0; i--)
      usage.push({ date: new Date(now - i * step).toISOString(),
        used_traffic: Math.round(base * GB *
          (1 + 0.55 * Math.sin(i / 2.3) + (i % 3) * 0.18)) });
    normalizeUsage(usage);
  }

  /* ---------------- demo data (?demo=1 / file:// only) ---------------- */
  function loadDemo() {
    var GB = 1024 * 1024 * 1024;
    var now = Date.now();
    normalizeUser({
      username: "Namizan", status: "active",
      used_traffic: Math.round((demoUnlimited ? 16 : 31.4) * GB),
      data_limit: demoUnlimited ? 0 : 80 * GB,
      expire: demoUnlimited ? null : Math.floor((now + 23 * 864e5) / 1000),
      online_at: Math.floor((now - 42 * 6e4) / 1000),
      subscription_url: "https://panel.example.com/sub/demo-token-123",
      note: lang === "fa" ? "اشتراک ویژهٔ مشتری قدیمی — تمدید با تخفیف."
                          : "Loyal customer — renewal discount applies.",
      last_client: "v2rayNG/1.10.11 (Android)",
      hwid_limit: 3, registered_devices: 2,
      support_url: "https://t.me/example_support",
      profile_title: "Namizan",
      update_interval: 12,
      next_plan: { data_limit: 100 * GB, expire: 30 * 86400,
                   add_remaining_traffic: true }
    });
    normalizeApps([{
      name: "Happ", platform: "android", recommended: true,
      description: { fa: "اندروید · ساده و سریع", en: "Android · simple & fast" },
      import_url: "happ://add/{url_raw}",
      download_links: [{ name: "Google Play", language: "en",
        url: "https://play.google.com/store/apps/details?id=com.happproxy" }],
      tutorial_url: "https://www.youtube.com/results?search_query=happ+proxy+import+subscription",
      preferred_format: "links"
    }]);
    state.announce = lang === "fa"
      ? "سرورهای جدید آلمان و هلند اضافه شدند؛ اشتراک را در برنامه به‌روز کنید."
      : "New Germany and Netherlands servers are live; refresh your subscription in the app.";
    state.announceUrl = "https://example.com/news";
    normalizeLinks([
      "vless://123e4567-e89b-12d3-a456-426614174000@de1.example.com:443?security=reality&sni=www.microsoft.com&fp=chrome&pbk=demoPublicKey0123456789abcdefghijklmnop&sid=abcd&type=tcp#🇩🇪 Germany · Frankfurt",
      "vless://123e4567-e89b-12d3-a456-426614174001@nl1.example.com:443?security=tls&type=ws&host=nl1.example.com&path=%2Fws#🇳🇱 Netherlands · Amsterdam",
      "trojan://demo-password@fi1.example.com:443?security=tls&sni=fi1.example.com#🇫🇮 Finland · Helsinki",
      "ss://YWVzLTI1Ni1nY206ZGVtby1wYXNzd29yZA==@se1.example.com:8388#🇸🇪 Sweden · Stockholm",
      "hysteria2://demo-password@ch1.example.com:443?sni=ch1.example.com#🇨🇭 Switzerland · Zurich",
      "wireguard://demoPrivateKey0123456789abcdefghijklmnopq%3D@wg1.example.com:51820?publickey=demoPublicKey0123456789abcdefghijklmnopq%3D&address=10.8.0.2%2F32&mtu=1280#WireGuard · Frankfurt"
    ]);
    /* apps come from the built-in catalog */
    loadDemoUsage(usageRange);
  }

  /* ---------------- data loading ---------------- */
  function subBase() {
    var path = location.pathname.replace(/\/+$/, "");
    return path;                       // e.g. /sub/<token>
  }
  function fetchJson(url) {
    return fetch(url, { headers: { "Accept": "application/json" }, credentials: "same-origin" })
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.text();
      })
      .then(function (text) {
        try { return JSON.parse(text); } catch (e) { return text; }
      });
  }
  function readEmbedded() {
    var el = $("pg-embedded-data");
    if (!el) return null;
    var text = el.textContent.replace(/<!--[\s\S]*?-->/g, "").trim();
    if (!text || text.indexOf("{") !== 0) return null;
    try { return JSON.parse(text); } catch (e) { return null; }
  }
  function applyPayload(data) {
    if (!data || typeof data !== "object") return;
    normalizeUser(data.user || data);
    normalizeAnnounce(data);
    if (data.links) normalizeLinks(data.links);
    if (data.apps || data.applications) normalizeApps(data.apps || data.applications);
    if (data.usage) normalizeUsage(data.usage);
  }
  var loading = false;
  function loadData(isRefresh) {
    if (isDemo) { loadDemo(); renderAll(); return Promise.resolve(); }
    if (loading) return Promise.resolve();
    loading = true;
    $("refreshBtn").classList.add("is-spinning");
    $("mainGrid").setAttribute("aria-busy", "true");
    var base = subBase();
    var jobs = [
      fetchJson(base + "/info").then(function (d) { applyPayload(d); return "info"; }),
      fetchUsage(usageRange, isRefresh).then(function (ok) {
        if (!ok && !isRefresh && usageRange === "24h" &&
            usageLoaded["24h"]) {
          usageRange = "7d";
          return fetchUsage("7d");
        }
        return ok;
      }).then(function () { return "usage"; })
    ];
    if (!state.links.length)
      jobs.push(fetchJson(base + "/links").then(function (d) { normalizeLinks(d); return "links"; }));
    if (!panelAppsLoaded)
      jobs.push(fetchJson(base + "/apps").then(function (d) { normalizeApps(d); return "apps"; }));
    renderChart(); /* reflect pending usage fetch (dim, keep chart) */
    return Promise.allSettled(jobs).then(function (results) {
      loading = false;
      $("refreshBtn").classList.remove("is-spinning");
      $("mainGrid").setAttribute("aria-busy", "false");
      var infoOk = results[0].status === "fulfilled";
      var haveAnything = state.username || state.links.length || state.used !== null;
      if (!infoOk && !haveAnything) showError(true);
      else showError(false);
      if (!state.subUrl) state.subUrl = location.origin + base;
      renderAll();
    });
  }
  function showError(show) {
    $("errorBanner").hidden = !show;
    if (show) $("errorText").textContent = t("loadError");
  }

  /* ---------------- rendering ---------------- */
  function applyLanguage() {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "fa" ? "rtl" : "ltr";
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      el.textContent = t(el.getAttribute("data-i18n"));
    });
    $("langBtn").textContent = lang === "fa" ? "EN" : "فارسی";
    $("configSearch").placeholder = t("searchPlaceholder");
    var brand = (typeof DEFAULT_BRAND !== "undefined") ? DEFAULT_BRAND : {};
    $("brandName").textContent = brand.name || "PasarGuard";
    $("brandSubtitle").textContent =
      (brand.subtitle && (brand.subtitle[lang] || brand.subtitle.en)) || "";
    $("footerBrand").textContent = (brand.name || "PasarGuard") +
      (isDemo ? " · " + t("demoNote") : "");
    var sub = (brand.subtitle && (brand.subtitle[lang] || brand.subtitle.en)) || "";
    document.title = state.profileTitle ||
      ((brand.name || "PasarGuard") + (sub ? " · " + sub : ""));
  }
  function applyBrand() {
    var brand = (typeof DEFAULT_BRAND !== "undefined") ? DEFAULT_BRAND : {};
    var mark = $("brandMark");
    var logo = safeIconUrl(brand.logoUrl) ||
      ((typeof PG_ASSETS !== "undefined" && PG_ASSETS.logo) || "");
    if (logo) {
      var img = document.createElement("img");
      img.src = logo; img.alt = "";
      mark.textContent = ""; mark.appendChild(img);
      mark.classList.toggle("is-default-logo", !brand.logoUrl);
    } else {
      mark.textContent = (brand.name || "P").trim().charAt(0).toUpperCase() || "P";
    }
    if (brand.accent && /^#[0-9a-fA-F]{3,8}$/.test(brand.accent))
      document.documentElement.style.setProperty("--accent", brand.accent);
  }
  function applyMode() {
    document.documentElement.setAttribute("data-mode", mode);
    $("modeBtn").hidden = THEME_META.modes.length < 2;
  }
  function renderHero() {
    var brand = (typeof DEFAULT_BRAND !== "undefined") ? DEFAULT_BRAND : {};
    $("usernameEl").textContent = state.username || "—";
    $("avatarEl").textContent = (state.username || "?").trim().charAt(0).toUpperCase();
    var pill = $("statusPill");
    pill.dataset.status = state.status;
    pill.textContent = (state.statusEmoji ? state.statusEmoji + " " : "") +
      t("status_" + state.status);
    /* last connection lives only here, in the same grouped card
       directly under the expiry row — never duplicated elsewhere */
    if (state.onlineAt) {
      $("statOnlineRow").hidden = false;
      $("statOnline").textContent =
        (Date.now() - state.onlineAt.getTime() < 3 * 60 * 1000)
          ? t("onlineNow") : fmtRelative(state.onlineAt);
    } else {
      $("statOnlineRow").hidden = true;
    }
    /* last client, only when the panel provides it */
    $("statClientRow").hidden = !state.lastClient;
    if (state.lastClient) $("statClient").textContent = state.lastClient;
    /* device capacity: only when a limit is set (0 = unlimited)
       or devices are registered — no "unlimited" noise otherwise */
    var showDevices = state.hwidLimitSet ||
      (state.deviceCount !== null && state.deviceCount > 0);
    $("statDevicesRow").hidden = !showDevices;
    if (showDevices) {
      $("statDevices").textContent = state.hwidLimit
        ? (state.deviceCount !== null
            ? fmtNum(state.deviceCount) + " " + t("ofTotal") + " " +
              fmtNum(state.hwidLimit) + " " + t("deviceUnit")
            : fmtNum(state.hwidLimit) + " " + t("deviceUnit"))
        : t("unlimited");
    }

    var used = state.used, limit = state.limit;
    var remaining = (used !== null && limit !== null) ? Math.max(0, limit - used) : null;
    var pctRemaining = (remaining !== null && limit > 0) ? remaining / limit : null;
    $("ringPercent").textContent = pctRemaining === null
      ? "∞" : fmtNum(Math.round(pctRemaining * 100)) + (lang === "fa" ? "٪" : "%");
    var circumference = 427.3;
    $("ringValue").style.strokeDashoffset =
      String(circumference * (1 - (pctRemaining === null ? 1 : pctRemaining)));
    $("ringWrap").setAttribute("aria-label",
      pctRemaining === null ? t("unlimited")
        : fmtNum(Math.round(pctRemaining * 100)) + " " + t("percentRemaining"));
    var pctUsed = (used !== null && limit) ? Math.min(100, used / limit * 100) : 0;
    $("trafficBar").style.width = pctUsed + "%";
    $("barUsed").textContent = t("used") + ": " + fmtBytes(used);
    $("barTotal").textContent = t("total") + ": " + (limit === null ? t("unlimited") : fmtBytes(limit));
    /* plan state + hero number: themes use these to avoid repeating
       "unlimited" and showing an empty progress track */
    document.body.dataset.plan = limit === null ? "unlimited" : "limited";
    document.body.dataset.expiry = state.expire ? "dated" : "none";
    if (limit === null) {
      $("heroNumber").textContent = fmtBytes(used);
      $("heroNumberLabel").textContent = t("used") + " · " + t("unlimited");
    } else {
      $("heroNumber").textContent = fmtBytes(remaining);
      $("heroNumberLabel").textContent =
        t("remaining") + " " + t("ofTotal") + " " + fmtBytes(limit);
    }

    $("statUsed").textContent = fmtBytes(used);
    $("statRemaining").textContent = limit === null ? t("unlimited") : fmtBytes(remaining);
    $("statTotal").textContent = limit === null ? t("unlimited") : fmtBytes(limit);

    var daysLeft = null;
    if (state.expire) daysLeft = Math.ceil((state.expire.getTime() - Date.now()) / 864e5);
    $("statDays").textContent = !state.expire ? "∞"
      : daysLeft <= 0 ? t("expired")
      : fmtNum(daysLeft) + " " + t("day");
    $("statExpiry").textContent = fmtDate(state.expire);

    var warn = "";
    if (state.status === "expired") warn = t("warnExpired");
    else if (state.status === "limited") warn = t("warnLimited");
    else if (state.status === "disabled") warn = t("warnDisabled");
    else if (state.status === "on_hold") warn = t("warnOnHold");
    else if (pctRemaining !== null && pctRemaining <= 0.1) warn = t("warnLowData");
    else if (daysLeft !== null && daysLeft <= 3 && daysLeft > 0) warn = t("warnLowTime");
    $("warningLine").hidden = !warn;
    $("warningLine").textContent = warn;

    $("subUrlInput").value = state.subUrl || "";
    var autoUpdate = $("autoUpdate");
    if (state.updateInterval) {
      autoUpdate.hidden = false;
      autoUpdate.textContent = t("updateIntervalLabel") + ": " +
        (state.updateInterval === 1 ? t("everyHour")
          : t("everyHours").replace("{n}", fmtNum(state.updateInterval)));
    } else autoUpdate.hidden = true;
    var support = completeSupportUrl(state.supportUrl) ||
      completeSupportUrl(brand.supportUrl);
    var supportBtn = $("supportBtn");
    if (support) { supportBtn.href = support; supportBtn.hidden = false; }
    else supportBtn.hidden = true;

    if (state.announce) {
      $("announce").hidden = false;
      $("announceText").textContent = state.announce;
      var link = $("announceLink");
      if (state.announceUrl) { link.href = state.announceUrl; link.hidden = false; }
      else link.hidden = true;
    } else $("announce").hidden = true;
  }

  function detectOs() {
    var ua = navigator.userAgent || "";
    if (/android/i.test(ua)) return "android";
    if (/iphone|ipad|ipod/i.test(ua)) return "ios";
    if (/windows/i.test(ua)) return "windows";
    if (/macintosh|mac os/i.test(ua)) return "macos";
    if (/linux/i.test(ua)) return "linux";
    return "";
  }
  function importUrlFor(app) {
    if (!app.importUrl || !state.subUrl) return "";
    var b64 = "";
    try { b64 = btoa(unescape(encodeURIComponent(state.subUrl))); }
    catch (e) { b64 = ""; }
    var url = app.importUrl
      .replace(/\{url_raw\}/gi, state.subUrl)
      .replace(/\{url_b64\}/gi, b64)
      .replace(/\{url\}/gi, encodeURIComponent(state.subUrl))
      .replace(/\{name\}/gi, encodeURIComponent(state.username || "PasarGuard"));
    return safeUrl(url, true);
  }
  /* Manual guide, written by us generically per app. Panel-provided
     tutorial_url / tutorial_markdown takes precedence over this. */
  function guideNode(app) {
    var box = document.createElement("div");
    box.className = "app-guide";
    box.hidden = true;
    if (app.tutorialText) {
      var p = document.createElement("p");
      p.className = "app-guide-text";
      p.textContent = app.tutorialText;
      box.appendChild(p);
      return box;
    }
    var ol = document.createElement("ol");
    ol.className = "guide-steps";
    [1, 2, 3, 4, 5].forEach(function (n) {
      var li = document.createElement("li");
      li.textContent = t("guideStep" + n).replace("{app}", app.name);
      ol.appendChild(li);
    });
    box.appendChild(ol);
    var copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "btn btn-small guide-copy";
    copyBtn.textContent = t("copySubLink");
    copyBtn.addEventListener("click", function () {
      if (state.subUrl) copyText(state.subUrl);
    });
    box.appendChild(copyBtn);
    var tip = document.createElement("p");
    tip.className = "guide-tip";
    tip.textContent = t("guideTip");
    box.appendChild(tip);
    return box;
  }
  function renderApps() {
    withDefaultApps();
    var platforms = [];
    state.apps.forEach(function (a) {
      if (a.platform && platforms.indexOf(a.platform) === -1) platforms.push(a.platform);
    });
    var order = ["android", "ios", "windows", "macos", "linux", "other"];
    platforms.sort(function (a, b) { return order.indexOf(a) - order.indexOf(b); });
    if (osFilter === null || platforms.indexOf(osFilter) === -1) {
      var detected = detectOs();
      osFilter = platforms.indexOf(detected) !== -1 ? detected : platforms[0];
    }
    /* device picker tiles */
    var chips = $("osChips");
    chips.innerHTML = "";
    platforms.forEach(function (p) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "device-tile" + (osFilter === p ? " is-active" : "");
      btn.setAttribute("aria-pressed", osFilter === p ? "true" : "false");
      btn.innerHTML = '<span class="device-tile-icon" aria-hidden="true">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
        'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
        (PLATFORM_ICONS[p] || PLATFORM_ICONS.other) + "</svg></span>" +
        "<span>" + esc(platformLabel(p)) + "</span>";
      btn.addEventListener("click", function () { osFilter = p; renderApps(); });
      chips.appendChild(btn);
    });
    var list = $("appList");
    list.innerHTML = "";
    var shown = state.apps.filter(function (a) {
      return !a.platform || a.platform === osFilter;
    });
    /* A panel-marked recommended app wins over the catalog default. */
    var panelRecommended = shown.some(function (a) {
      return a.fromPanel && a.recommended;
    });
    shown.forEach(function (a) {
      a._recommended = !!a.recommended && (a.fromPanel || !panelRecommended);
    });
    shown.sort(function (a, b) {
      return (b._recommended ? 1 : 0) - (a._recommended ? 1 : 0);
    });
    $("appsEmpty").hidden = shown.length > 0;
    var homeAppsNote = $("homeAppsNote");
    if (homeAppsNote) homeAppsNote.textContent =
      fmtNum(state.apps.length) + " " + t("appsCount");
    shown.forEach(function (app) {
      var li = document.createElement("li");
      li.className = "app-item";
      var iconSrc = iconForApp(app);
      var tileStyle = (!iconSrc && app.color && /^#[0-9a-fA-F]{6}$/.test(app.color))
        ? ' style="background:' + app.color + '"' : "";
      var iconHtml = iconSrc
        ? '<span class="app-icon"><img src="' + esc(iconSrc) + '" alt="" loading="lazy"></span>'
        : '<span class="app-icon app-icon-fallback" aria-hidden="true"' + tileStyle + ">" +
          esc(app.name.charAt(0).toUpperCase()) + "</span>";
      var sub = (lang === "fa" ? (app.descFa || app.description)
                               : (app.descEn || app.description)) ||
        (app.platform ? platformLabel(app.platform) : "");
      if (app.preferredFormat)
        sub = (sub ? sub + " · " : "") + t("preferredFormat") + ": " +
          app.preferredFormat;
      li.innerHTML = iconHtml +
        '<span class="app-meta"><strong>' + esc(app.name) +
        (app._recommended
          ? ' <span class="recommended-badge">' + esc(t("recommended")) + "</span>"
          : "") + "</strong></span>";
      var imp = importUrlFor(app);
      /* Compact row only; every action lives in the detail sheet. */
      li.tabIndex = 0; li.setAttribute("role", "button");
      li.setAttribute("aria-haspopup", "dialog");
      li.setAttribute("aria-label", app.name);
      var chev = document.createElement("span");
      chev.className = "row-chevron"; chev.textContent = "›";
      chev.setAttribute("aria-hidden", "true");
      li.appendChild(chev);
      var openApp = function () {
        var acts = [];
        if (imp) acts.push({ label: t("importApp"), href: imp, primary: true });
        if (app.downloadUrl) acts.push({ label: t("download"),
          href: app.downloadUrl, external: true });
        if (app.tutorialUrl) acts.push({ label: "▶ " + t("tutorial"),
          href: app.tutorialUrl, external: true });
        var extra = null;
        if (!app.tutorialUrl) {
          extra = document.createElement("div");
          var guide = guideNode(app);
          var toggle = document.createElement("button");
          toggle.type = "button";
          toggle.className = "btn guide-toggle";
          toggle.textContent = t("manualGuide");
          toggle.setAttribute("aria-expanded", "false");
          toggle.addEventListener("click", function () {
            guide.hidden = !guide.hidden;
            toggle.setAttribute("aria-expanded", guide.hidden ? "false" : "true");
            toggle.classList.toggle("is-open", !guide.hidden);
          });
          extra.appendChild(toggle);
          extra.appendChild(guide);
        }
        openDetail(app.name, sub, acts, extra);
      };
      li.addEventListener("click", openApp);
      li.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openApp(); }
      });
      list.appendChild(li);
    });
  }

  function wireguardConf(cfg) {
    if (/^\[Interface\]/i.test(cfg.raw)) return cfg.raw;
    try {
      var u = new URL(cfg.raw);
      var q = u.searchParams;
      var lines = ["[Interface]",
        "PrivateKey = " + decodeURIComponent(u.username || ""),
        "Address = " + (q.get("address") || "10.8.0.2/32")];
      if (q.get("mtu")) lines.push("MTU = " + q.get("mtu"));
      if (q.get("dns")) lines.push("DNS = " + q.get("dns"));
      lines.push("", "[Peer]",
        "PublicKey = " + (q.get("publickey") || q.get("publicKey") || ""));
      if (q.get("presharedkey")) lines.push("PresharedKey = " + q.get("presharedkey"));
      lines.push("Endpoint = " + u.host,
        "AllowedIPs = " + (q.get("allowedips") || "0.0.0.0/0, ::/0"),
        "PersistentKeepalive = 25");
      return lines.join("\n") + "\n";
    } catch (e) { return cfg.raw; }
  }
  function renderConfigs() {
    var searchRow = $("configSearchRow");
    var searchInput = $("configSearch");
    /* search only earns its space with many servers */
    if (searchRow) searchRow.hidden = state.links.length <= 8;
    if (state.links.length <= 8 && searchInput.value) searchInput.value = "";
    var query = (searchInput.value || "").trim().toLowerCase();
    var list = $("configList");
    list.innerHTML = "";
    var shown = state.links.filter(function (c) {
      return !query ||
        c.remark.toLowerCase().indexOf(query) !== -1 ||
        c.protocol.indexOf(query) !== -1 ||
        c.host.toLowerCase().indexOf(query) !== -1;
    });
    $("configsCount").textContent = state.links.length
      ? fmtNum(shown.length) + " " + t("ofTotal") + " " + fmtNum(state.links.length) +
        " " + t("serversCount")
      : "";
    $("configsEmpty").hidden = shown.length > 0;
    var homeServersNote = $("homeServersNote");
    if (homeServersNote) homeServersNote.textContent = state.links.length
      ? fmtNum(state.links.length) + " " + t("serversCount") : "";
    var capped = !query && !configsExpanded && shown.length > 5;
    var visible = capped ? shown.slice(0, 5) : shown;
    var toggleBtn = $("configsToggle");
    if (toggleBtn) {
      toggleBtn.hidden = !!query || shown.length <= 5;
      toggleBtn.textContent = configsExpanded
        ? t("hideServers")
        : t("showAllServers").replace("{n}", fmtNum(shown.length));
      toggleBtn.setAttribute("aria-expanded",
        configsExpanded ? "true" : "false");
    }
    visible.forEach(function (cfg) {
      /* compact single-line row: flag + name + protocol badge + chevron.
         Address and actions live in the detail sheet. */
      var li = document.createElement("li");
      li.className = "config-item";
      li.tabIndex = 0;
      li.setAttribute("role", "button");
      li.setAttribute("aria-label", cfg.remark);
      li.innerHTML =
        '<span class="config-meta"><strong><span class="config-name">' +
        esc(cfg.remark) + '</span><span class="proto-tag">' +
        esc(cfg.protocol) + "</span></strong></span>" +
        '<span class="row-chevron" aria-hidden="true">›</span>';
      var downloadConf = function () {
        var blob = new Blob([wireguardConf(cfg)], { type: "text/plain" });
        var a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = (cfg.remark.replace(/[^\w\- ]+/g, "").trim() || "wireguard") + ".conf";
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      };
      var openCfg = function () {
        var acts = [
          { label: t("copy"), primary: true,
            onClick: function () { copyText(cfg.raw); } },
          { label: "QR",
            onClick: function () { closeDetail(); openQr(cfg.raw, cfg.remark); } }
        ];
        if (cfg.protocol === "wireguard")
          acts.push({ label: t("downloadConf"), onClick: downloadConf });
        openDetail(cfg.remark,
          cfg.protocol.toUpperCase() + (cfg.host ? " · " + cfg.host : ""), acts);
      };
      li.addEventListener("click", openCfg);
      li.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openCfg(); }
      });
      list.appendChild(li);
    });
  }

  function renderChart() {
    var canvas = $("usageChart"), empty = $("usageEmpty");
    var points = state.usage;
    var usageBlock = $("usageBlock");
    if (usageBlock) usageBlock.hidden = false;
    USAGE_RANGES.forEach(function (r) {
      var btn = $("usageRangeBtn-" + r.id);
      if (!btn) return;
      btn.classList.toggle("is-active", usageRange === r.id);
      btn.setAttribute("aria-pressed", usageRange === r.id ? "true" : "false");
    });
    var pending = !!usagePending[usageRange];
    if (usageBlock) usageBlock.classList.toggle("is-loading", pending);
    if (!points || points.length < 2) {
      canvas.hidden = true;
      /* Empty text only after a completed fetch for this range;
         before that the reserved chart area stays blank. */
      empty.hidden = !usageLoaded[usageRange];
      empty.textContent = t("usageEmptyRange");
      $("usageNote").textContent = "";
      return;
    }
    canvas.hidden = false; empty.hidden = true;
    var rangeTotal = points.reduce(function (a, p) { return a + p.v; }, 0);
    $("usageNote").textContent = t("usageRangeTotal")
      .replace("{v}", fmtBytes(rangeTotal));
    canvas.setAttribute("aria-label", t("chartLabel"));
    var dpr = window.devicePixelRatio || 1;
    var width = canvas.clientWidth || canvas.parentElement.clientWidth || 320;
    /* Desktop: draw at the height the balanced account card gives
       the chart (instead of stretching a fixed 180px bitmap). */
    var height = 180;
    if (window.innerWidth >= 960 && canvas.parentElement) {
      var wrapStyle = getComputedStyle(canvas.parentElement);
      var wrapPad = (parseFloat(wrapStyle.paddingTop) || 0) +
        (parseFloat(wrapStyle.paddingBottom) || 0);
      height = Math.max(180,
        (canvas.parentElement.clientHeight || 0) - wrapPad);
    }
    canvas.width = width * dpr; canvas.height = height * dpr;
    canvas.style.height = height + "px";
    var ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);
    var styles = getComputedStyle(document.documentElement);
    var accent = styles.getPropertyValue("--accent").trim() || "#6d7cff";
    var accent2 = styles.getPropertyValue("--accent-2").trim() || "#38d6c4";
    var muted = styles.getPropertyValue("--muted").trim() || "#9aa7ba";
    var padL = 8, padR = 8, padT = 32, padB = 26;
    var max = Math.max.apply(null, points.map(function (p) { return p.v; })) || 1;
    var maxHead = max * 1.08; /* headroom so peaks/dots are not clipped */
    var x = function (i) { return padL + (width - padL - padR) * i / (points.length - 1); };
    var y = function (v) { return padT + (height - padT - padB) * (1 - v / maxHead); };
    /* grid lines */
    ctx.strokeStyle = muted; ctx.globalAlpha = 0.18; ctx.lineWidth = 1;
    [0.25, 0.5, 0.75, 1].forEach(function (f) {
      ctx.beginPath(); ctx.moveTo(padL, y(max * f)); ctx.lineTo(width - padR, y(max * f)); ctx.stroke();
    });
    ctx.globalAlpha = 1;
    /* area */
    var grad = ctx.createLinearGradient(0, padT, 0, height - padB);
    grad.addColorStop(0, accent); grad.addColorStop(1, accent2);
    ctx.beginPath();
    points.forEach(function (p, i) {
      if (i === 0) ctx.moveTo(x(i), y(p.v)); else ctx.lineTo(x(i), y(p.v));
    });
    ctx.lineTo(x(points.length - 1), height - padB);
    ctx.lineTo(x(0), height - padB);
    ctx.closePath();
    ctx.globalAlpha = 0.22; ctx.fillStyle = grad; ctx.fill(); ctx.globalAlpha = 1;
    /* line + dots */
    ctx.beginPath();
    points.forEach(function (p, i) {
      if (i === 0) ctx.moveTo(x(i), y(p.v)); else ctx.lineTo(x(i), y(p.v));
    });
    ctx.strokeStyle = grad; ctx.lineWidth = 2.5; ctx.lineJoin = "round"; ctx.stroke();
    if (points.length <= 31) {
      ctx.fillStyle = accent;
      points.forEach(function (p, i) {
        ctx.beginPath(); ctx.arc(x(i), y(p.v), 3, 0, Math.PI * 2); ctx.fill();
      });
    }
    /* labels: max value + first/mid/last dates */
    ctx.fillStyle = muted;
    ctx.font = "12px " + (styles.getPropertyValue("--font") || "sans-serif");
    ctx.textAlign = lang === "fa" ? "right" : "left";
    ctx.fillText(fmtBytes(max), lang === "fa" ? width - padR : padL, 16);
    ctx.textAlign = "center";
    [0, Math.floor((points.length - 1) / 2), points.length - 1].forEach(function (i) {
      var lbl = usageRangeDef(usageRange).period !== "day"
        ? new Intl.DateTimeFormat(lang === "fa" ? "fa-IR" : "en-GB",
            { hour: "2-digit", minute: "2-digit" }).format(new Date(points[i].t))
        : fmtDateShort(new Date(points[i].t));
      ctx.fillText(lbl,
        Math.min(Math.max(x(i), 26), width - 26), height - 8);
    });
  }

  /* No details section: the per-user note is a standalone card and
     important plan notices surface as one small notice card. */
  function renderNoteNotice() {
    var hasNote = !!(state.note && state.note.trim());
    $("sec-note").hidden = !hasNote;
    if (hasNote) $("noteText").textContent = state.note.trim();
    var lines = [];
    if (state.nextPlan) {
      var np = state.nextPlan, npParts = [];
      if (typeof np === "string") npParts.push(np);
      else if (np && typeof np === "object") {
        var npName = pick(np, ["name", "title", "plan_name"]);
        if (npName) npParts.push(String(npName));
        var npLimit = toNumber(pick(np, ["data_limit", "traffic_limit", "limit"]));
        if (npLimit) npParts.push(t("nextPlanTraffic")
          .replace("{v}", fmtBytes(npLimit)));
        var npExpire = pick(np, ["expire", "duration", "days", "expire_days"]);
        var npNum = toNumber(npExpire);
        if (npNum && npNum > 1e9) npParts.push(fmtDate(parseDate(npExpire)));
        else if (npNum) npParts.push(t("nextPlanDays").replace("{n}",
          fmtNum(npNum > 3650 ? Math.round(npNum / 86400) : npNum)));
        if (np.add_remaining_traffic || np.addRemainingTraffic)
          npParts.push(t("nextPlanAddRemaining"));
      }
      if (npParts.length)
        lines.push(t("nextPlanLabel") + ": " + npParts.join(" · "));
    }
    if (state.activationDeadline &&
        state.activationDeadline.getTime() > Date.now())
      lines.push(t("activationLabel") + ": " +
        fmtDate(state.activationDeadline));
    if (state.autoDelete)
      lines.push(t("autoDeleteLabel") + ": " +
        (state.autoDelete.date ? fmtDate(state.autoDelete.date)
          : t("autoDeleteDays").replace("{n}", fmtNum(state.autoDelete.days))));
    $("sec-notice").hidden = lines.length === 0;
    var list = $("noticeList");
    list.innerHTML = "";
    lines.forEach(function (line) {
      var li = document.createElement("li");
      li.textContent = line;
      list.appendChild(li);
    });
  }

  /* Subscription formats (PasarGuard v5: /<token>/<format>).
     Values verified against PasarGuard/panel ConfigFormat enum. */
  var SUB_FORMATS = [
    { value: "links", name: "Links", color: "#0a84ff",
      icon: '<path d="M10 14a5 5 0 0 0 7.1 0l2.4-2.4a5 5 0 0 0-7.1-7.1L11 5.9"/><path d="M14 10a5 5 0 0 0-7.1 0L4.5 12.4a5 5 0 0 0 7.1 7.1L13 18.1"/>',
      descFa: "لینک‌های اشتراک (V2Ray)", descEn: "Share links (V2Ray)" },
    { value: "links_base64", name: "Links (Base64)", color: "#5e5ce6",
      icon: '<path d="m8 7-5 5 5 5"/><path d="m16 7 5 5-5 5"/><path d="m13.5 4-3 16"/>',
      descFa: "لینک‌ها به‌صورت Base64", descEn: "Base64-encoded links" },
    { value: "xray", name: "Xray", color: "#30b158",
      icon: '<path d="M5 4l14 16"/><path d="M19 4L5 20"/>',
      descFa: "کانفیگ JSON برای Xray", descEn: "Xray JSON config" },
    { value: "wireguard", name: "WireGuard", color: "#88171a",
      icon: '<path d="M12 3l7 2.6V11c0 4.6-3 7.9-7 10-4-2.1-7-5.4-7-10V5.6Z"/><path d="m9 11.6 2.2 2.2L15.4 9.6"/>',
      descFa: "کانفیگ WireGuard", descEn: "WireGuard config" },
    { value: "sing_box", name: "sing-box", color: "#ff9f0a",
      icon: '<path d="M12 3 4.5 7.2v9.6L12 21l7.5-4.2V7.2Z"/><path d="M4.5 7.2 12 11.4l7.5-4.2"/><path d="M12 11.4V21"/>',
      descFa: "کانفیگ JSON برای sing-box", descEn: "sing-box JSON config" },
    { value: "clash", name: "Clash", color: "#64d2ff",
      icon: '<path d="M5.5 10.5 4 4.8l5.2 2.6a8.6 8.6 0 0 1 5.6 0L20 4.8l-1.5 5.7a7.4 7.4 0 1 1-13 0Z"/><path d="M9.2 14.2h.01M14.8 14.2h.01"/><path d="M10.6 17.2c.4.4 2.4.4 2.8 0"/>',
      descFa: "کانفیگ YAML برای Clash", descEn: "Clash YAML config" },
    { value: "clash_meta", name: "Clash Meta", color: "#bf5af2",
      icon: '<path d="m12 3.5 9 4.7-9 4.7-9-4.7Z"/><path d="m3.6 12.6 8.4 4.4 8.4-4.4"/><path d="m3.6 16.9 8.4 4.4 8.4-4.4"/>',
      descFa: "کانفیگ YAML برای Mihomo", descEn: "Mihomo / Clash Meta YAML" },
    { value: "outline", name: "Outline", color: "#ff375f",
      icon: '<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="3.4"/>',
      descFa: "فرمت Outline (Shadowsocks)", descEn: "Outline format (Shadowsocks)" }
  ];
  function formatUrl(value) {
    if (!state.subUrl) return "";
    var base = state.subUrl.split("#")[0].split("?")[0].replace(/\/+$/, "");
    return base + "/" + value;
  }
  function formatIcon(f) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ' +
      'aria-hidden="true">' + (f.icon || "") + "</svg>";
  }
  function renderFormats() {
    var section = $("sec-formats"), list = $("formatList");
    if (!section || !list) return;
    var formats = SUB_FORMATS.filter(function (f) {
      return !state.formatsEnabled || state.formatsEnabled[f.value];
    });
    section.hidden = !state.subUrl || formats.length === 0;
    list.innerHTML = "";
    formats.forEach(function (f) {
      var url = formatUrl(f.value);
      var desc = lang === "fa" ? f.descFa : f.descEn;
      var li = document.createElement("li");
      li.className = "app-item format-item";
      li.tabIndex = 0;
      li.setAttribute("role", "button");
      li.setAttribute("aria-haspopup", "dialog");
      li.setAttribute("aria-label", f.name + " · " + desc);
      li.innerHTML =
        '<span class="app-icon format-icon" aria-hidden="true" style="background:' +
        f.color + '">' + formatIcon(f) + "</span>" +
        '<span class="app-meta format-meta"><strong>' + esc(f.name) +
        "</strong></span>" +
        '<span class="row-chevron" aria-hidden="true">›</span>';
      var open = function () {
        openDetail(f.name, desc + "\n" + url, [
          { label: t("copy"), primary: true,
            onClick: function () { copyText(url); } },
          { label: "QR",
            onClick: function () { closeDetail(); openQr(url, f.name); } },
          { label: t("downloadFormat"), href: url, external: true }
        ]);
      };
      li.addEventListener("click", open);
      li.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); }
      });
      list.appendChild(li);
    });
  }

  function renderAll() {
    applyLanguage();
    renderHero();
    renderNoteNotice();
    renderFormats();
    renderApps();
    renderConfigs();
    renderChart();
  }

  /* ---------------- actions ---------------- */
  var toastTimer = null;
  function toast(msg) {
    var el = $("toast");
    el.textContent = msg; el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 2400);
  }
  function copyText(text) {
    function done() { toast(t("copied")); }
    function fail() {
      var ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy") ? done() : toast(t("copyFailed")); }
      catch (e) { toast(t("copyFailed")); }
      ta.remove();
    }
    if (navigator.clipboard && window.isSecureContext)
      navigator.clipboard.writeText(text).then(done, fail);
    else fail();
  }
  function openQr(text, title) {
    qrCurrentText = text;
    $("qrModalTitle").textContent = title || "QR";
    $("qrRemark").textContent = title || "";
    var ok = window.PGQR && PGQR.drawToCanvas($("qrCanvas"), text,
      { pixels: 528, dark: "#111318", light: "#ffffff" });
    $("qrCanvas").hidden = !ok;
    $("qrTooLong").hidden = !!ok;
    $("qrModal").hidden = false;
    $("qrCloseBtn").focus();
  }
  function closeQr() { $("qrModal").hidden = true; }

  /* ---------- detail sheet (midnight) ---------- */
  function openDetail(title, sub, actions, extra) {
    $("detailTitle").textContent = title || "";
    $("detailSub").textContent = sub || "";
    var box = $("detailActions");
    box.innerHTML = "";
    (actions || []).forEach(function (a) {
      var el = document.createElement(a.href ? "a" : "button");
      el.className = "btn" + (a.primary ? " btn-primary" : "");
      el.textContent = a.label;
      if (a.href) {
        el.href = a.href;
        if (a.external) { el.target = "_blank"; el.rel = "noopener noreferrer"; }
      } else {
        el.type = "button";
        el.addEventListener("click", a.onClick);
      }
      box.appendChild(el);
    });
    var extraBox = $("detailExtra");
    if (extraBox) {
      extraBox.innerHTML = "";
      if (extra) extraBox.appendChild(extra);
    }
    $("detailSheet").hidden = false;
    $("detailCloseBtn").focus();
  }
  function closeDetail() { $("detailSheet").hidden = true; }

  /* ---------- accordion sections (all themes) ---------- */
  var ACCORDIONS = [
    { section: "sec-servers", toggle: "serversToggle", body: "serversBody",
      mobileOpen: false },
    { section: "sec-apps", toggle: "appsToggle", body: "appsBody",
      mobileOpen: true },
    { section: "sec-formats", toggle: "formatsToggle", body: "formatsBody",
      mobileOpen: false }
  ];
  var accordionTouched = false;
  function setAccordion(def, expanded) {
    var sec = $(def.section), toggle = $(def.toggle), body = $(def.body);
    if (!sec || !toggle || !body) return;
    sec.classList.toggle("is-collapsed", !expanded);
    toggle.setAttribute("aria-expanded", expanded ? "true" : "false");
    body.setAttribute("aria-hidden", expanded ? "false" : "true");
    if ("inert" in body) body.inert = !expanded;
  }
  function accordionExpanded(def) {
    var toggle = $(def.toggle);
    return !toggle || toggle.getAttribute("aria-expanded") !== "false";
  }
  function applyAccordionDefaults() {
    var mobile = typeof window !== "undefined" && window.innerWidth &&
      window.innerWidth <= 760;
    ACCORDIONS.forEach(function (def) {
      setAccordion(def, mobile ? def.mobileOpen : true);
    });
  }
  function expandAccordion(sectionId) {
    ACCORDIONS.forEach(function (def) {
      if (def.section === sectionId) setAccordion(def, true);
    });
  }
  function initAccordions() {
    ACCORDIONS.forEach(function (def) {
      var toggle = $(def.toggle);
      if (!toggle || !toggle.addEventListener) return;
      toggle.addEventListener("click", function () {
        accordionTouched = true;
        setAccordion(def, !accordionExpanded(def));
      });
    });
    applyAccordionDefaults();
    if (typeof window !== "undefined" && window.matchMedia) {
      var mq = window.matchMedia("(max-width: 760px)");
      var onChange = function (e) {
        if (!e.matches) {
          ACCORDIONS.forEach(function (def) { setAccordion(def, true); });
        } else if (!accordionTouched) {
          applyAccordionDefaults();
        }
      };
      if (mq.addEventListener) mq.addEventListener("change", onChange);
      else if (mq.addListener) mq.addListener(onChange);
    }
  }

  /* ---------- per-theme navigation ---------- */
  function setActiveTab(tab, expandSection) {
    document.body.dataset.activeTab = tab;
    document.querySelectorAll(".tabbar button[data-tab]").forEach(function (b) {
      b.classList.toggle("is-active", b.dataset.tab === tab);
    });
    document.querySelectorAll(".section-nav button[data-section]").forEach(function (b) {
      b.classList.toggle("is-active", b.dataset.section === tab);
    });
    if (expandSection && tab === "servers") expandAccordion("sec-servers");
    if (expandSection && tab === "apps") expandAccordion("sec-apps");
    renderChart();
  }
  function bindNavigation() {
    document.body.dataset.nav = navMode;
    document.querySelectorAll(".section-nav button[data-section]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var target = btn.dataset.section;
        if (navMode === "segmented") {
          setActiveTab(target, true);
          window.scrollTo({ top: 0, behavior: "smooth" });
        } else {
          var sec = $(target === "home" ? "sec-home"
            : target === "servers" ? "sec-servers" : "sec-apps");
          setActiveTab(target, true);
          if (sec) sec.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    });
    /* scroll-spy for anchor-style navs */
    if (["spy", "pill", "textnav", "stack"].indexOf(navMode) !== -1 &&
        typeof IntersectionObserver !== "undefined") {
      var map = { "sec-home": "home", "sec-servers": "servers", "sec-apps": "apps" };
      var spy = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting && map[en.target.id]) setActiveTab(map[en.target.id]);
        });
      }, { rootMargin: "-30% 0px -55% 0px" });
      ["sec-home", "sec-servers", "sec-apps"].forEach(function (id) {
        var el = $(id); if (el && el.id) spy.observe(el);
      });
    }
    /* sage: bottom sheets opened from home action rows */
    document.querySelectorAll("[data-open-sheet]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var sec = $(btn.dataset.openSheet === "servers" ? "sec-servers" : "sec-apps");
        if (!sec) return;
        expandAccordion(sec.id);
        sec.classList.add("sheet-open");
        $("sheetBackdrop").hidden = false;
        renderChart();
      });
    });
    function closeSheets() {
      document.querySelectorAll(".sheet-open").forEach(function (el) {
        el.classList.remove("sheet-open");
      });
      $("sheetBackdrop").hidden = true;
    }
    document.querySelectorAll("[data-close-sheet]").forEach(function (btn) {
      btn.addEventListener("click", closeSheets);
    });
    $("sheetBackdrop").addEventListener("click", closeSheets);
    /* servers / connect / formats: accordion cards in every theme */
    initAccordions();
    $("detailCloseBtn").addEventListener("click", closeDetail);
    $("detailSheet").addEventListener("click", function (e) {
      if (e.target === this) closeDetail();
    });
  }

  function bindEvents() {
    $("copySubBtn").addEventListener("click", function () {
      if (state.subUrl) copyText(state.subUrl);
    });
    $("qrSubBtn").addEventListener("click", function () {
      if (state.subUrl) openQr(state.subUrl, t("subLink"));
    });
    $("qrCloseBtn").addEventListener("click", closeQr);
    $("qrModal").addEventListener("click", function (e) {
      if (e.target === this) closeQr();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { closeQr(); closeDetail(); }
    });
    $("qrCopyBtn").addEventListener("click", function () { copyText(qrCurrentText); });
    $("refreshBtn").addEventListener("click", function () { loadData(true); });
    $("retryBtn").addEventListener("click", function () { showError(false); loadData(true); });
    $("langBtn").addEventListener("click", function () {
      lang = lang === "fa" ? "en" : "fa";
      try { localStorage.setItem("pg-lang", lang); } catch (e) { /* ignore */ }
      if (isDemo) loadDemo();
      renderAll();
    });
    $("modeBtn").addEventListener("click", function () {
      mode = mode === "dark" ? "light" : "dark";
      try { localStorage.setItem("pg-mode", mode); } catch (e) { /* ignore */ }
      applyMode(); renderChart();
    });
    $("configSearch").addEventListener("input", renderConfigs);
    USAGE_RANGES.forEach(function (r) {
      var btn = $("usageRangeBtn-" + r.id);
      if (!btn) return;
      btn.addEventListener("click", function () {
        if (usageRange === r.id) return;
        usageRange = r.id;
        if (usageCache[r.id]) {
          state.usage = usageCache[r.id];
          usageShownRange = r.id;
        } else if (usageLoaded[r.id] && !isDemo) {
          state.usage = [];
          usageShownRange = r.id;
        }
        /* otherwise keep the previous range's chart on screen
           until the fetch for the new range completes */
        var job = fetchUsage(r.id);
        renderChart();
        job.then(function () { renderChart(); });
        renderChart(); /* demo data loads synchronously */
      });
    });
    $("copyAllBtn").addEventListener("click", function () {
      if (state.links.length)
        copyText(state.links.map(function (c) { return c.raw; }).join("\n"));
    });
    $("configsToggle").addEventListener("click", function () {
      configsExpanded = !configsExpanded;
      renderConfigs();
    });
    document.querySelectorAll(".tabbar button[data-tab]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        setActiveTab(btn.dataset.tab, true);
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });
    var resizeTimer = null;
    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(renderChart, 180);
    });
  }

  /* ---------------- boot ---------------- */
  applyMode();
  applyBrand();
  bindEvents();
  bindNavigation();
  if (isDemo) {
    loadDemo();
    $("mainGrid").setAttribute("aria-busy", "false");
    renderAll();
  } else {
    var embedded = readEmbedded();
    if (embedded) {
      applyPayload(embedded);
      if (!state.subUrl) state.subUrl = location.origin + subBase();
      renderAll();
    } else {
      applyLanguage();
    }
    loadData(false);
  }
})();
