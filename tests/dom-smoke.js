/* DOM smoke tests for src/core.js + syntax check of every built template.
 * Uses a minimal DOM stub (no jsdom dependency). Run: node tests/dom-smoke.js */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
let failures = 0;
function check(name, cond, extra) {
  console.log((cond ? "PASS " : "FAIL ") + name + (extra ? " — " + extra : ""));
  if (!cond) failures++;
}

/* ---------- 1. syntax-check scripts inside all built templates ---------- */
const slugs = fs.readdirSync(path.join(ROOT, "templates")).sort();
check("10 templates built", slugs.length === 10, slugs.join(","));
for (const slug of slugs) {
  const html = fs.readFileSync(path.join(ROOT, "templates", slug, "index.html"), "utf8");
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  let ok = scripts.length === 4;
  for (const s of scripts) { try { new vm.Script(s); } catch (e) { ok = false; } }
  check(`syntax ${slug}`, ok, scripts.length + " script blocks");
  check(`self-contained ${slug}`,
    !/src="https?:|href="https?:\/\/[^"]*\.css|@import|url\(https?:/.test(html));
  check(`jinja block ${slug}`, html.includes('id="pg-embedded-data"') &&
    html.includes("tojson"));
  const homeAt = html.indexOf('id="sec-home"');
  const devicesAt = html.indexOf('id="statDevicesRow"');
  const usageAt = html.indexOf('id="usageBlock"');
  const subBoxAt = html.indexOf('class="sub-box"');
  check(`usage chart inside account card ${slug}`,
    homeAt !== -1 && devicesAt > homeAt && usageAt > devicesAt &&
    subBoxAt > usageAt && !html.includes("usage-card") &&
    !html.includes('id="usageCard"'),
    [homeAt, devicesAt, usageAt, subBoxAt].join(","));
}

/* ---------- 2. minimal DOM stub ---------- */
class El {
  constructor(tag) {
    this.tagName = (tag || "div").toUpperCase();
    this.children = []; this.style = {}; this.dataset = {};
    this._text = ""; this._html = ""; this.hidden = false; this.value = "";
    this.className = ""; this.clientWidth = 420;
    this.parentElement = { clientWidth: 420 };
    this.classList = {
      _set: new Set(),
      add(c) { this._set.add(c); }, remove(c) { this._set.delete(c); },
      toggle(c, force) { force ? this._set.add(c) : this._set.delete(c); },
      contains(c) { return this._set.has(c); }
    };
  }
  set textContent(v) { this._text = String(v); }
  get textContent() { return this._text; }
  set innerHTML(v) { this._html = String(v); if (!v) this.children = []; }
  get innerHTML() { return this._html; }
  setAttribute(k, v) { this["attr_" + k] = v; }
  getAttribute(k) { return this["attr_" + k] || null; }
  appendChild(c) { this.children.push(c); return c; }
  remove() {}
  addEventListener(type, fn) {
    (this._listeners = this._listeners || {})[type] =
      (this._listeners[type] || []).concat(fn);
  }
  querySelector() { return new El("span"); }
  querySelectorAll() { return []; }
  focus() {} click() {} select() {}
  getContext() {
    const grad = { addColorStop() {} };
    return new Proxy({}, { get: (t, p) =>
      p === "createLinearGradient" ? () => grad :
      p === "measureText" ? () => ({ width: 10 }) : () => {} });
  }
}

function bootScenario({ search, embeddedText, fetchImpl, innerWidth }) {
  const byId = {};
  const documentStub = {
    title: "",
    documentElement: Object.assign(new El("html"),
      { style: { setProperty() {} }, lang: "", dir: "" }),
    body: Object.assign(new El("body"), { dataset: { activeTab: "home" } }),
    getElementById(id) { return byId[id] || (byId[id] = new El("div")); },
    createElement(tag) { return new El(tag); },
    querySelectorAll() { return []; },
    addEventListener() {}
  };
  documentStub.getElementById("pg-embedded-data").textContent = embeddedText || "";
  documentStub.getElementById("configSearch").value = "";

  const sandbox = {
    console, URLSearchParams, URL, Intl, Date, Math, JSON, Promise,
    setTimeout, clearTimeout, Blob: class {}, escape, unescape, atob, btoa,
    document: documentStub,
    navigator: { userAgent: "Mozilla/5.0 (Linux; Android 14) Chrome/120 Mobile",
      clipboard: { writeText: (txt) => { byId.__copied = txt; return Promise.resolve(); } } },
    location: { search, protocol: "https:", pathname: "/sub/testtoken",
                origin: "https://panel.example.com" },
    localStorage: { _m: {}, getItem(k) { return this._m[k] || null; },
                    setItem(k, v) { this._m[k] = v; } },
    getComputedStyle: () => ({ getPropertyValue: () => "" }),
    fetch: fetchImpl,
    DEFAULT_BRAND: { name: "TestBrand", subtitle: { fa: "اشتراک", en: "Sub" },
                     logoUrl: "", supportUrl: "", accent: "" },
    THEME_META: { slug: "test", modes: ["dark", "light"], defaultMode: "dark" }
  };
  sandbox.innerWidth = innerWidth || 1280;
  sandbox.matchMedia = (q) => ({
    matches: q.includes("max-width") && sandbox.innerWidth <= 760,
    addEventListener() {}, addListener() {} });
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.isSecureContext = true;
  sandbox.devicePixelRatio = 2;
  sandbox.addEventListener = () => {};
  sandbox.scrollTo = () => {};
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(ROOT, "src/qr.js"), "utf8"), sandbox);
  vm.runInContext(fs.readFileSync(path.join(ROOT, "src/assets.js"), "utf8"), sandbox);
  vm.runInContext(fs.readFileSync(path.join(ROOT, "src/core.js"), "utf8"), sandbox);
  return byId;
}
const tick = () => new Promise(r => setTimeout(r, 30));

(async () => {
  /* ---------- 3. demo mode ---------- */
  let els = bootScenario({ search: "?demo=1", fetchImpl: () => Promise.reject(new Error("no net")) });
  check("demo username", els.usernameEl.textContent === "Namizan", els.usernameEl.textContent);
  check("demo status fa", els.statusPill.textContent === "فعال", els.statusPill.textContent);
  check("demo ring percent", /٪/.test(els.ringPercent.textContent), els.ringPercent.textContent);
  check("demo configs capped at 5 + show-all toggle",
        els.configList.children.length === 5 &&
        els.configsToggle.hidden === false &&
        els.configsToggle.textContent.includes("نمایش همهٔ سرورها") &&
        els.configsToggle.textContent.includes("۶"),
        els.configsToggle.textContent);
  els.configsToggle._listeners.click[0]();
  check("show-all expands to 6, toggle becomes hide",
        els.configList.children.length === 6 &&
        els.configsToggle.textContent.includes("بستن لیست"));
  els.configsToggle._listeners.click[0]();
  check("hide collapses back to 5", els.configList.children.length === 5);
  els.copyAllBtn._listeners.click[0]();
  check("copy-all copies every config link",
        (els.__copied || "").split("\n").length === 6 &&
        els.__copied.includes("vless://") &&
        els.__copied.includes("wireguard://"),
        String((els.__copied || "").split("\n").length));
  const firstRow = els.configList.children[0];
  check("compact server row: name + badge + chevron, no address line",
        firstRow.innerHTML.includes("config-name") &&
        firstRow.innerHTML.includes("proto-tag") &&
        firstRow.innerHTML.includes("row-chevron") &&
        !firstRow.innerHTML.includes("config-host") &&
        !firstRow.innerHTML.includes("de1.example.com") &&
        !firstRow.innerHTML.includes("config-actions"),
        firstRow.innerHTML);
  check("search hidden with 6 servers", els.configSearchRow.hidden === true);
  firstRow._listeners.click[0]();
  check("tap server row opens detail sheet with address + copy/QR",
        els.detailSheet.hidden === false &&
        els.detailTitle.textContent.includes("Germany") &&
        els.detailSub.textContent.includes("de1.example.com:443") &&
        els.detailActions.children.length === 2,
        els.detailSub.textContent);
  els.detailActions.children[0]._listeners.click[0]();
  check("detail sheet copy copies the config",
        (els.__copied || "").startsWith("vless://"), els.__copied);
  els.configsToggle._listeners.click[0]();
  els.configList.children[5]._listeners.click[0]();
  check("wireguard sheet also offers .conf download",
        els.detailActions.children.length === 3,
        String(els.detailActions.children.length));
  els.configsToggle._listeners.click[0]();
  check("demo apps rendered (android filter)", els.appList.children.length >= 2,
        String(els.appList.children.length));
  check("demo sub url", els.subUrlInput.value.includes("demo-token"));
  check("demo announce visible", els.announce.hidden === false);
  check("demo chart visible inside account card",
        els.usageBlock.hidden === false && els.usageChart.hidden === false);
  check("demo expiry jalali", /۱۴۰/.test(els.statExpiry.textContent), els.statExpiry.textContent);
  check("demo note standalone card shown", els["sec-note"].hidden === false &&
        els.noteText.textContent.includes("تخفیف"), els.noteText.textContent);
  check("demo no details section anywhere",
        els["sec-details"] === undefined && els.detailsList === undefined);
  check("demo auto-update under link hint",
        els.autoUpdate.hidden === false &&
        els.autoUpdate.textContent.includes("هر ۱۲ ساعت"),
        els.autoUpdate.textContent);
  check("no last IP row anywhere",
        els.statIpRow === undefined && els.statIp === undefined);
  check("demo last client row (friendly UA)",
        els.statClientRow.hidden === false &&
        els.statClient.textContent === "v2rayNG 1.10.11",
        els.statClient.textContent);
  check("demo device capacity row (2 of 3)",
        els.statDevicesRow.hidden === false &&
        els.statDevices.textContent === "۲ از ۳ دستگاه",
        els.statDevices.textContent);
  const noticeHtml = els.noticeList.children.map(c => c.textContent).join(" ");
  check("demo next plan notice card",
        els["sec-notice"].hidden === false &&
        noticeHtml.includes("پلن بعدی"), noticeHtml);
  check("demo usage default 24h active + range total",
        els["usageRangeBtn-24h"].classList.contains("is-active") &&
        els.usageNote.textContent.includes("مصرف این بازه"),
        els.usageNote.textContent);
  for (const rid of ["1h", "12h", "7d", "30d", "90d"]) {
    els["usageRangeBtn-" + rid]._listeners.click[0]();
    check("demo usage range " + rid + " switches + chart visible",
          els["usageRangeBtn-" + rid].classList.contains("is-active") &&
          els.usageChart.hidden === false &&
          els.usageEmpty.hidden === true);
  }
  /* apps connect flow: device tiles, recommended first, guide */
  check("device tiles rendered, android preselected",
        els.osChips.children.length >= 4 &&
        els.osChips.children[0].className.includes("device-tile") &&
        els.osChips.children[0].className.includes("is-active") &&
        els.osChips.children[0].innerHTML.includes("اندروید"),
        els.osChips.children.map(c => c.innerHTML.slice(0, 40)).join(" | "));
  const firstApp = els.appList.children[0];
  check("recommended app first with badge (panel Happ wins)",
        firstApp.innerHTML.includes("Happ") &&
        firstApp.innerHTML.includes("recommended-badge") &&
        firstApp.innerHTML.includes("پیشنهادی"),
        firstApp.innerHTML.slice(0, 160));
  const v2 = els.appList.children.find(li => li.innerHTML.includes("v2rayNG"));
  check("catalog recommended badge suppressed when panel recommends",
        !!v2 && !v2.innerHTML.includes("recommended-badge"));
  check("app rows compact: icon+name+chevron, no inline actions/guide",
        v2.children.length === 1 &&
        v2.children[0].className === "row-chevron" &&
        !v2.innerHTML.includes("<small>") &&
        els.appList.children.every(li =>
          li.children.length === 1 &&
          li.children[0].className === "row-chevron" &&
          li.getAttribute("role") === "button"),
        v2.innerHTML.slice(0, 160));
  v2._listeners.click[0]();
  const appActs = els.detailActions.children;
  check("tap app opens sheet: big add button + download",
        els.detailSheet.hidden === false &&
        els.detailTitle.textContent === "v2rayNG" &&
        appActs.length === 2 &&
        appActs[0].className.includes("btn-primary") &&
        appActs[0].textContent.includes("افزودن اشتراک به برنامه") &&
        appActs[0].href.startsWith("v2rayng://") &&
        appActs[1].textContent.includes("دانلود"),
        appActs.map(a => a.textContent + ":" + (a.href || "")).join(" "));
  const guideWrap = els.detailExtra.children[0];
  const guideToggle = guideWrap.children.find(c =>
    c.className.includes("guide-toggle"));
  const guide = guideWrap.children.find(c => c.className === "app-guide");
  check("manual guide inside sheet, collapsed, 5 steps",
        !!guide && guide.hidden === true &&
        guide.children[0].children.length === 5 &&
        guide.children[0].children[1].textContent.includes("Import from clipboard"),
        guide && guide.children[0].children.map(x => x.textContent).join(" / "));
  guideToggle._listeners.click[0]();
  check("manual guide toggle opens in sheet",
        guide.hidden === false &&
        guideToggle.getAttribute("aria-expanded") === "true");
  guideToggle._listeners.click[0]();
  check("manual guide toggle closes in sheet", guide.hidden === true);
  firstApp._listeners.click[0]();
  check("panel tutorial_url takes precedence in sheet",
        els.detailTitle.textContent === "Happ" &&
        els.detailActions.children.some(c =>
          (c.href || "").includes("youtube.com")) &&
        els.detailExtra.children.length === 0,
        els.detailActions.children.map(c => c.textContent).join(" "));
  check("demo last connection relative (42 min ago)",
        els.statOnlineRow.hidden === false &&
        els.statOnline.textContent === "۴۲ دقیقه پیش",
        els.statOnline.textContent);
  check("demo formats section 8 formats",
        els["sec-formats"].hidden === false &&
        els.formatList.children.length === 8,
        String(els.formatList.children.length));
  const fmtRow = els.formatList.children[0];
  check("demo format rows compact (icon+name+chevron, no description/buttons)",
        fmtRow.className.includes("app-item") &&
        fmtRow.innerHTML.includes("<svg") &&
        fmtRow.innerHTML.includes("<strong>Links</strong>") &&
        fmtRow.innerHTML.includes("row-chevron") &&
        !fmtRow.innerHTML.includes("<small>") &&
        !fmtRow.innerHTML.includes("لینک‌های اشتراک") &&
        els.formatList.children.every(r => !r.innerHTML.includes("<small>")) &&
        !fmtRow.innerHTML.includes("format-actions") &&
        fmtRow.getAttribute("role") === "button",
        fmtRow.className + " " + fmtRow.innerHTML.slice(0, 120));
  check("demo format icons are svg glyphs, not letters",
        els.formatList.children.every(r => r.innerHTML.includes("<svg")));
  fmtRow._listeners.click[0]();
  check("format row tap opens detail sheet with description",
        els.detailSheet.hidden === false &&
        els.detailTitle.textContent === "Links" &&
        els.detailSub.textContent.includes("لینک‌های اشتراک (V2Ray)") &&
        els.detailSub.textContent.includes("/links"),
        els.detailTitle.textContent + " | " + els.detailSub.textContent);
  const fmtActs = els.detailActions.children;
  check("format sheet actions copy/QR/download",
        fmtActs.length === 3 &&
        fmtActs[0].textContent === "کپی" &&
        fmtActs[1].textContent === "QR" &&
        fmtActs[2].textContent === "دانلود" &&
        /\/links$/.test(fmtActs[2].href),
        fmtActs.map(a => a.textContent + ":" + (a.href || "")).join(" "));
  els.formatList.children[7]._listeners.keydown[0](
    { key: "Enter", preventDefault() {} });
  check("format row Enter opens sheet (Outline)",
        els.detailTitle.textContent === "Outline" &&
        /\/outline$/.test(els.detailActions.children[2].href),
        els.detailTitle.textContent);
  check("demo support complete url shown",
        els.supportBtn.hidden === false &&
        els.supportBtn.href.includes("t.me/example_support"));

  /* ---------- 4. embedded Jinja data (rendered shape) + failing /info ---------- */
  const embedded = "<!--\n-->" + JSON.stringify({
    user: { username: "<script>alert(1)</script>", status: "UserStatus.limited",
            used_traffic: 53687091200, data_limit: 53687091200,
            expire: "2027-01-15 10:30:00+00:00",
            subscription_url: "https://panel.example.com/sub/abc",
            support_url: "https://t.me/support", online_at: null },
    links: ["vless://uuid@de.example.com:443?security=tls#Berlin"],
    apps: [{ name: "v2rayNG", platform: "android", description: "",
             import_url: "v2rayng://install-config?url={url}",
             download_url: "https://example.com/app", icon: "" }],
    announce: "Hello \"world\" <b>test</b>", announce_url: "javascript:alert(1)"
  }) + "<!--\n-->";
  els = bootScenario({ search: "", embeddedText: embedded,
                       fetchImpl: () => Promise.reject(new Error("404")) });
  await tick();
  check("embedded username as text", els.usernameEl.textContent === "<script>alert(1)</script>");
  check("embedded status enum parsed", els.statusPill.textContent === "اتمام حجم",
        els.statusPill.textContent);
  check("embedded announce as text", els.announceText.textContent.includes("<b>test</b>"));
  check("embedded javascript: announce_url blocked", els.announceLink.hidden === true);
  check("embedded configs", els.configList.children.length === 1);
  check("embedded no error banner (data present)", els.errorBanner.hidden === true);
  check("embedded support shown", els.supportBtn.hidden === false);

  /* ---------- 5. endpoint-only mode ---------- */
  const routes = {
    "/sub/testtoken/info": { username: "api.user", status: "active",
      used_traffic: 1073741824, data_limit: 10737418240,
      expire: Math.floor(Date.now() / 1000) + 86400 * 10,
      subscription_url: "https://panel.example.com/sub/testtoken",
      announce: "", support_url: "" },
    "/sub/testtoken/links": ["trojan://pw@fi.example.com:443#Helsinki",
                             "ss://YWVz@se.example.com:8388#Stockholm"],
    "/sub/testtoken/apps": { applications: [
      { name: "Happ", platform: "android", import_url: "happ://add/{url}",
        download_url: "https://example.com" }] },
    "/sub/testtoken/usage": { period: "hour",
      start: "2026-12-29T00:00:00Z", end: "2026-12-30T00:00:00Z",
      stats: { "1": [
        { period_start: "2026-12-29T10:00:00Z", total_traffic: 100000000 },
        { period_start: "2026-12-29T11:00:00Z", total_traffic: 200000000 }],
               "2": [
        { period_start: "2026-12-29T10:00:00Z", total_traffic: 50000000 },
        { period_start: "2026-12-29T11:00:00Z", total_traffic: 150000000 }] } }
  };
  els = bootScenario({ search: "", embeddedText: "<!-- {% if user %} -->{{ x|tojson }}<!-- {% endif %} -->",
    fetchImpl: (url) => routes[url.split("?")[0]]
      ? Promise.resolve({ ok: true, text: () => Promise.resolve(JSON.stringify(routes[url.split("?")[0]])) })
      : Promise.reject(new Error("404")) });
  await tick();
  check("api username", els.usernameEl.textContent === "api.user", els.usernameEl.textContent);
  check("api configs", els.configList.children.length === 2);
  check("api apps merged with defaults", els.appList.children.length === 5,
        String(els.appList.children.length));
  check("api chart (panel stats shape summed across nodes)",
        els.usageChart.hidden === false &&
        els.usageNote.textContent.includes("مصرف این بازه"),
        els.usageNote.textContent);
  check("api days left", /۱۰/.test(els.statDays.textContent), els.statDays.textContent);

  /* ---------- 5a2. embedded note survives empty /info refresh ---------- */
  const embeddedNote = "<!--\n-->" + JSON.stringify({
    user: { username: "note.user", status: "active", used_traffic: 1,
            data_limit: 10737418240,
            expire: Math.floor(Date.now() / 1000) + 86400 * 30,
            note: "یادداشت مهم کاربر",
            subscription_url: "https://panel.example.com/sub/testtoken" },
    links: ["vless://uuid@de.example.com:443?security=tls#Germany"],
    apps: [], announce: "", announce_url: ""
  }) + "<!--\n-->";
  let infoCalls = 0;
  els = bootScenario({ search: "", embeddedText: embeddedNote,
    fetchImpl: (url) => {
      if (!url.split("?")[0].endsWith("/info"))
        return Promise.reject(new Error("404"));
      infoCalls++;
      return Promise.resolve({ ok: true, text: () => Promise.resolve(JSON.stringify({
        username: "note.user", status: "active", used_traffic: 2,
        data_limit: 10737418240,
        expire: Math.floor(Date.now() / 1000) + 86400 * 30,
        note: infoCalls === 1 ? "" : "   ",
        subscription_url: "https://panel.example.com/sub/testtoken"
      })) });
    } });
  await tick();
  check("embedded note survives /info refresh with note:\"\"",
        els["sec-note"].hidden === false &&
        els.noteText.textContent === "یادداشت مهم کاربر",
        els.noteText.textContent);
  els.refreshBtn._listeners.click[0]();
  await tick();
  check("embedded note survives whitespace-only note refresh",
        infoCalls === 2 && els["sec-note"].hidden === false &&
        els.noteText.textContent === "یادداشت مهم کاربر",
        els.noteText.textContent);

  /* ---------- 5b. panel with NO apps + unlimited/no-expiry user ---------- */
  const embeddedEmpty = "<!--\n-->" + JSON.stringify({
    user: { username: "free.user", status: "active", used_traffic: 17179869184,
            data_limit: 0, expire: null,
            subscription_url: "https://panel.example.com/sub/free" },
    links: ["vless://uuid@de.example.com:443?security=tls#Germany"],
    apps: [], announce: "", announce_url: ""
  }) + "<!--\n-->";
  els = bootScenario({ search: "", embeddedText: embeddedEmpty,
                       fetchImpl: () => Promise.reject(new Error("404")) });
  await tick();
  check("default apps shown when panel apps empty (android)",
        els.appList.children.length === 5, String(els.appList.children.length));
  check("default apps have embedded icons",
        els.appList.children.some(li => li.innerHTML.includes("data:image/webp")));
  check("unlimited ring", els.ringPercent.textContent === "∞", els.ringPercent.textContent);
  check("no-expiry label", els.statExpiry.textContent === "بدون انقضا",
        els.statExpiry.textContent);
  check("usage empty range message inside visible account card",
        els.usageBlock.hidden === false &&
        els.usageChart.hidden === true &&
        els.usageEmpty.hidden === false &&
        els.usageEmpty.textContent.includes("برای این بازه داده‌ای نیست"),
        els.usageEmpty.textContent);
  check("note/notice/ip/client/devices hidden when panel gives nothing",
        els["sec-note"].hidden === true && els["sec-notice"].hidden === true &&
        els.statClientRow.hidden === true &&
        els.statDevicesRow.hidden === true);

  /* ---------- 5c. bare support, on_hold, empty announce, deadlines ---------- */
  const embeddedHold = "<!--\n-->" + JSON.stringify({
    user: { username: "hold.user", status: "on_hold", status_emoji: "⏸",
            used_traffic: 0, data_limit: 10737418240, expire: null,
            subscription_url: "https://panel.example.com/sub/hold",
            support_url: "https://t.me/",
            on_hold_timeout: "2027-02-01T00:00:00Z",
            auto_delete_in_days: 7, hwid_limit: 2 },
    links: [], apps: [], announce: "   ", announce_url: ""
  }) + "<!--\n-->";
  els = bootScenario({ search: "", embeddedText: embeddedHold,
                       fetchImpl: () => Promise.reject(new Error("404")) });
  await tick();
  check("bare t.me support hidden", els.supportBtn.hidden === true);
  check("on_hold status + emoji", els.statusPill.textContent.includes("در انتظار فعال‌سازی") &&
        els.statusPill.textContent.includes("⏸"), els.statusPill.textContent);
  check("empty announce hidden", els.announce.hidden === true);
  const holdHtml = els.noticeList.children.map(c => c.textContent).join(" ");
  check("activation + auto-delete notices",
        els["sec-notice"].hidden === false &&
        holdHtml.includes("مهلت فعال‌سازی") && holdHtml.includes("حذف خودکار"),
        holdHtml);
  check("hwid limit without device count shows capacity",
        els.statDevicesRow.hidden === false &&
        els.statDevices.textContent === "۲ دستگاه",
        els.statDevices.textContent);

  /* ---------- 5d. creator never shown; relative last connection ---------- */
  const relUser = (onlineMsAgo) => "<!--\n-->" + JSON.stringify({
    user: { username: "rel.user", status: "active", used_traffic: 1,
            data_limit: 10737418240,
            expire: Math.floor(Date.now() / 1000) + 86400 * 30,
            online_at: Math.floor((Date.now() - onlineMsAgo) / 1000),
            admin: "Namizan", created_by: "Namizan",
            subscription_url: "https://panel.example.com/sub/rel" },
    links: [], apps: [], announce: "", announce_url: ""
  }) + "<!--\n-->";
  els = bootScenario({ search: "", embeddedText: relUser(2 * 36e5),
                       fetchImpl: () => Promise.reject(new Error("404")) });
  await tick();
  check("creator never shown; no note/notice without data",
        els["sec-note"].hidden === true && els["sec-notice"].hidden === true);
  check("last connection 2 hours ago (fa)",
        els.statOnline.textContent === "۲ ساعت پیش", els.statOnline.textContent);
  const yNoon = new Date(); yNoon.setDate(yNoon.getDate() - 1);
  yNoon.setHours(12, 0, 0, 0);
  els = bootScenario({ search: "", embeddedText: relUser(Date.now() - yNoon.getTime()),
                       fetchImpl: () => Promise.reject(new Error("404")) });
  await tick();
  check("last connection yesterday (fa)",
        els.statOnline.textContent === "دیروز", els.statOnline.textContent);
  els = bootScenario({ search: "", embeddedText: relUser(3 * 864e5),
                       fetchImpl: () => Promise.reject(new Error("404")) });
  await tick();
  check("last connection 3 days ago (fa)",
        els.statOnline.textContent === "۳ روز پیش", els.statOnline.textContent);
  els = bootScenario({ search: "?lang=en", embeddedText: relUser(2 * 36e5),
                       fetchImpl: () => Promise.reject(new Error("404")) });
  await tick();
  check("last connection 2 hours ago (en)",
        els.statOnline.textContent === "2 hours ago", els.statOnline.textContent);
  els = bootScenario({ search: "", embeddedText: relUser(60 * 1000),
                       fetchImpl: () => Promise.reject(new Error("404")) });
  await tick();
  check("last connection online state kept",
        els.statOnline.textContent === "آنلاین", els.statOnline.textContent);

  /* ---------- 5e. last client/capacity defensive fields ---------- */
  const embeddedClient = "<!--\n-->" + JSON.stringify({
    user: { username: "cli.user", status: "active", used_traffic: 1,
            data_limit: 0, expire: null, ip: "198.51.100.7",
            hwid_limit: 0,
            updates: [{ user_agent: "Happ/2.5.1 (iOS)", ip: "198.51.100.99" }],
            subscription_url: "https://panel.example.com/sub/cli" },
    links: [], apps: [], announce: "", announce_url: ""
  }) + "<!--\n-->";
  els = bootScenario({ search: "", embeddedText: embeddedClient,
                       fetchImpl: () => Promise.reject(new Error("404")) });
  await tick();
  check("panel ip fields produce no IP row",
        els.statIpRow === undefined && els.statIp === undefined);
  check("last client from client-update user_agent",
        els.statClientRow.hidden === false &&
        els.statClient.textContent === "Happ 2.5.1",
        els.statClient.textContent);
  check("hwid_limit 0 shows unlimited capacity",
        els.statDevicesRow.hidden === false &&
        els.statDevices.textContent === "نامحدود",
        els.statDevices.textContent);

  /* ---------- 5d. many servers: search appears only above 8 ---------- */
  const manyLinks = Array.from({ length: 9 }, (_, i) =>
    `vless://uuid-${i}@srv${i}.example.com:443#Server ${i + 1}`);
  els = bootScenario({ search: "", embeddedText: "<!--\n-->" + JSON.stringify({
      user: { username: "many.user", status: "active", used_traffic: 1,
              data_limit: 0, expire: null,
              subscription_url: "https://panel.example.com/sub/many" },
      links: manyLinks, apps: [], announce: "", announce_url: ""
    }) + "<!--\n-->",
    fetchImpl: () => Promise.reject(new Error("404")) });
  await tick();
  check("search shown with 9 servers, list still capped at 5",
        els.configSearchRow.hidden === false &&
        els.configList.children.length === 5 &&
        els.configsToggle.hidden === false);
  els.configSearch.value = "server 9";
  els.configSearch._listeners.input[0]();
  check("search filters compact rows",
        els.configList.children.length === 1 &&
        els.configList.children[0].innerHTML.includes("Server 9"));

  /* ---------- 6. total failure -> error banner with retry ---------- */
  els = bootScenario({ search: "", embeddedText: "",
                       fetchImpl: () => Promise.reject(new Error("down")) });
  await tick();
  check("failure shows error banner", els.errorBanner.hidden === false);


  /* ---------- 6b. usage chart: no flicker on load/refresh/range ---------- */
  {
    const usageResolvers = [];
    const jsonRes = obj => Promise.resolve({
      ok: true, text: () => Promise.resolve(JSON.stringify(obj)) });
    const embedded = JSON.stringify({
      user: { username: "Flicker", status: "active", used_traffic: 10,
              data_limit: 0, expire: null,
              subscription_url: "https://panel.example.com/sub/x" },
      links: ["vless://uuid@de.example.com:443?security=tls#Germany"],
      apps: [], announce: "", announce_url: "" }) + "<!--\n-->";
    els = bootScenario({ search: "", embeddedText: embedded,
      fetchImpl: url => {
        if (url.includes("/usage"))
          return new Promise(res => usageResolvers.push(res));
        if (url.includes("/info"))
          return jsonRes({ username: "Flicker", status: "active",
            used_traffic: 10, data_limit: 0, expire: null,
            subscription_url: "https://panel.example.com/sub/x" });
        return jsonRes([]);
      } });
    check("initial load: empty message hidden while usage fetch pending",
          els.usageEmpty.hidden === true);
    const usageData = { stats: { "1": [
      { period_start: "2026-12-30T00:00:00Z", total_traffic: 100 },
      { period_start: "2026-12-30T01:00:00Z", total_traffic: 300 },
      { period_start: "2026-12-30T02:00:00Z", total_traffic: 200 } ] } };
    const resolveUsage = obj => usageResolvers.shift()(
      { ok: true, text: () => Promise.resolve(JSON.stringify(obj)) });
    resolveUsage(usageData);
    await tick();
    check("chart + total shown after usage fetch",
          els.usageChart.hidden === false && els.usageEmpty.hidden === true &&
          els.usageNote.textContent.includes("مصرف این بازه"),
          els.usageNote.textContent);
    const noteBefore = els.usageNote.textContent;
    els["usageRangeBtn-7d"]._listeners.click[0]();
    check("range switch: previous chart + total stay, no empty flash",
          els.usageChart.hidden === false && els.usageEmpty.hidden === true &&
          els.usageNote.textContent === noteBefore);
    resolveUsage(usageData);
    await tick();
    els.refreshBtn._listeners.click[0]();
    check("refresh: chart + total stay while revalidating",
          els.usageChart.hidden === false && els.usageEmpty.hidden === true &&
          els.usageNote.textContent === noteBefore);
    resolveUsage({ stats: {} });
    await tick();
    check("empty message only after completed fetch returns no data",
          els.usageChart.hidden === true && els.usageEmpty.hidden === false);
  }

  /* ---------- 6c. accordion defaults: mobile vs desktop ---------- */
  els = bootScenario({ search: "?demo=1", innerWidth: 390,
                       fetchImpl: () => Promise.reject(new Error("no net")) });
  check("mobile: servers+formats collapsed, connect expanded",
        els["sec-servers"].classList.contains("is-collapsed") &&
        els["sec-formats"].classList.contains("is-collapsed") &&
        !els["sec-apps"].classList.contains("is-collapsed") &&
        els.serversToggle.getAttribute("aria-expanded") === "false" &&
        els.appsToggle.getAttribute("aria-expanded") === "true" &&
        els.formatsToggle.getAttribute("aria-expanded") === "false" &&
        els.serversBody.getAttribute("aria-hidden") === "true" &&
        els.appsBody.getAttribute("aria-hidden") === "false");
  els.serversToggle._listeners.click[0]();
  check("accordion toggle expands servers + aria",
        !els["sec-servers"].classList.contains("is-collapsed") &&
        els.serversToggle.getAttribute("aria-expanded") === "true" &&
        els.serversBody.getAttribute("aria-hidden") === "false");
  els.serversToggle._listeners.click[0]();
  check("accordion toggle collapses servers again",
        els["sec-servers"].classList.contains("is-collapsed") &&
        els.serversToggle.getAttribute("aria-expanded") === "false");
  els = bootScenario({ search: "?demo=1", innerWidth: 1280,
                       fetchImpl: () => Promise.reject(new Error("no net")) });
  check("desktop: all three accordions expanded",
        ["sec-servers", "sec-apps", "sec-formats"].every(id =>
          !els[id].classList.contains("is-collapsed")) &&
        els.serversToggle.getAttribute("aria-expanded") === "true" &&
        els.appsToggle.getAttribute("aria-expanded") === "true" &&
        els.formatsToggle.getAttribute("aria-expanded") === "true");

  /* ---------- 7. v4 navigation models ---------- */
  const coreSrc = fs.readFileSync(path.join(ROOT, "src/core.js"), "utf8");
  const tplSrc = fs.readFileSync(path.join(ROOT, "src/template.html"), "utf8");
  check("nav modes map covers 10 themes",
    ["scroll","segmented","detail","tabbar","spy","stack","textnav","accordion","sheet","pill"]
      .every(m => coreSrc.includes('"' + m + '"')));
  check("section nav + home actions + detail sheet in template",
    tplSrc.includes("section-nav") && tplSrc.includes("home-actions") &&
    tplSrc.includes("detailSheet") && tplSrc.includes("sheetBackdrop"));
  check("detail/sheet/accordion handlers in core",
    coreSrc.includes("openDetail") && coreSrc.includes("data-open-sheet") &&
    coreSrc.includes("initAccordions") && coreSrc.includes("IntersectionObserver"));
  check("three accordion cards with aria wiring in template",
    ["sec-servers", "sec-apps", "sec-formats"].every(id =>
      tplSrc.includes('id="' + id + '"')) &&
    (tplSrc.match(/accordion-card/g) || []).length === 3 &&
    (tplSrc.match(/class="accordion-toggle"/g) || []).length === 3 &&
    tplSrc.includes('aria-controls="serversBody"') &&
    tplSrc.includes('aria-controls="appsBody"') &&
    tplSrc.includes('aria-controls="formatsBody"') &&
    tplSrc.includes("accordion-chevron") &&
    !coreSrc.includes("app-connect"));
  const liquidCss = fs.readFileSync(path.join(ROOT, "src/themes/liquid.css"), "utf8");
  check("liquid is the floating tab bar theme",
    liquidCss.includes(".tabbar{display:flex !important"));
  for (const slug of slugs.filter(x => x !== "liquid")) {
    const css = fs.readFileSync(path.join(ROOT, "src/themes", slug + ".css"), "utf8");
    check(`no floating tab bar in ${slug}`,
      !css.includes(".tabbar{display:flex !important"));
  }
  check("no details section in template/core",
    !tplSrc.includes("sec-details") && !tplSrc.includes("جزئیات اشتراک") &&
    !coreSrc.includes("renderDetails") && tplSrc.includes("sec-note") &&
    tplSrc.includes("sec-notice"));
  check("last connection/client/devices grouped in home card",
    /stat-expiry[\s\S]*?stat-online[\s\S]*?stat-client[\s\S]*?stat-devices/.test(tplSrc) &&
    ["1h","12h","24h","7d","30d","90d"].every(r =>
      tplSrc.includes("usageRangeBtn-" + r)) &&
    tplSrc.includes("copyAllBtn") && tplSrc.includes("configsToggle") &&
    tplSrc.includes("device-tiles") && tplSrc.includes("detailExtra") &&
    !tplSrc.includes("statIpRow") && !coreSrc.includes("lastIp") &&
    !coreSrc.includes('pick(u, ["ip"'));
  check("last connection grouped right under expiry, shown once",
    /stat-expiry[\s\S]*?<\/div>\s*<div class="stat stat-wide stat-online"/.test(tplSrc) &&
    !tplSrc.includes("onlineLine") && !coreSrc.includes("onlineLine") &&
    !coreSrc.includes("ownerLabel") && !tplSrc.includes('"_admin.username"') &&
    !tplSrc.includes('"admin":'));
  check("usage ranges map to panel periods minute/hour/day",
    coreSrc.includes('period: "minute"') &&
    coreSrc.includes('period: "hour"') &&
    coreSrc.includes('period: "day"') &&
    coreSrc.includes("/usage?period=") &&
    !coreSrc.includes("usageDayBtn"));
  const baseCss = fs.readFileSync(path.join(ROOT, "src/base.css"), "utf8");
  check("desktop grid: shell-aligned header, balanced columns, capped link",
    baseCss.includes("@media (min-width:960px)") &&
    baseCss.includes("--desktop-shell-w:1120px") &&
    baseCss.includes("padding-inline:max(24px,calc((100% - var(--desktop-shell-w))/2))") &&
    baseCss.includes("body .grid>.hero{grid-column:span 12") &&
    baseCss.includes("body .grid>.configs-card{grid-column:span 7") &&
    baseCss.includes("grid-column:span 5;grid-row:span 2") &&
    baseCss.includes("body .grid>.formats-card{grid-column:span 7") &&
    baseCss.includes("grid-template-columns:repeat(2,minmax(0,1fr))") &&
    baseCss.includes("width:min(760px,100%)") &&
    baseCss.includes("#copySubBtn{flex:0 0 220px}") &&
    baseCss.includes('grid-template-areas:"head head" "body usage" "sub sub"'));
  check("chart peaks have headroom padding",
    coreSrc.includes("padT = 32") && coreSrc.includes("maxHead = max * 1.08"));
  check("demo name Namizan, no brand subtitle default",
    tplSrc.includes('subtitle: { fa: "", en: "" }') && coreSrc.includes('"Namizan"'));

  console.log(failures === 0 ? "\nALL SMOKE TESTS PASSED" : "\n" + failures + " FAILURES");
  process.exit(failures ? 1 : 0);
})();
