#!/usr/bin/env python3
"""Desktop layout checks for all 10 templates (headless Chromium).

Regression guard for the desktop imbalance: header content must align
with the shell edges, account stats/chart must end together, the
subscription copy button must stay narrow, Servers + Formats must
form one column beside Connect with matching bottoms, rows must not
stretch empty, and no card may contain a >40px void — at
1920/1440 fa/RTL/dark and 1280 en/LTR/light.

Requires playwright + chromium (workspace venv .venv-shots):
  ~/workspace/.venv-shots/bin/python tests/desktop-layout.py
"""
import os
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
CHROME = os.environ.get(
    "CHROME_BIN",
    str(Path.home() / "workspace/.puppeteer/chrome-headless-shell/"
        "linux-159.0.8154.112/chrome-headless-shell-linux64/"
        "chrome-headless-shell"),
)
SLUGS = ["bento", "aurora", "midnight", "liquid", "neon",
         "royal", "minimal", "rgb", "nature", "orbit"]
TAB_THEMES = {"aurora", "liquid"}  # servers/apps live on their own tab

MEASURE = r"""
() => {
  const rect = e => {
    if (!e) return null;
    const r = e.getBoundingClientRect();
    return { x: r.x, y: r.y + scrollY, w: r.width, h: r.height,
             b: r.bottom + scrollY, r: r.right };
  };
  const visible = e => e && !e.hidden &&
    getComputedStyle(e).display !== 'none' &&
    getComputedStyle(e).position !== 'fixed' &&
    getComputedStyle(e).visibility !== 'hidden' &&
    e.getBoundingClientRect().width > 0;
  const one = s => rect(document.querySelector(s));
  const secs = [...document.querySelectorAll('.grid > section')]
    .filter(visible)
    .map(e => ({ id: e.id, ...rect(e) }));
  const overlaps = [];
  for (let i = 0; i < secs.length; i++)
    for (let j = i + 1; j < secs.length; j++) {
      const a = secs[i], b = secs[j];
      const ox = Math.min(a.r, b.r) - Math.max(a.x, b.x);
      const oy = Math.min(a.b, b.b) - Math.max(a.y, b.y);
      if (ox > 2 && oy > 2) overlaps.push(a.id + '/' + b.id);
    }
  const rowWidths = s => [...document.querySelectorAll(s)]
    .filter(visible).map(e => e.getBoundingClientRect().width);
  const contentBottom = id => {
    const inner = document.querySelector('#' + id + ' .accordion-inner');
    if (!inner) return null;
    const kids = [...inner.children].filter(visible)
      .map(e => e.getBoundingClientRect().bottom + scrollY);
    return kids.length ? Math.max(...kids) : null;
  };
  const fmtItems = [...document.querySelectorAll('#formatList .format-item')]
    .filter(visible);
  return {
    dir: document.documentElement.dir,
    hscroll: document.documentElement.scrollWidth > innerWidth + 1,
    overlaps,
    shell: one('.shell'), brand: one('.brand'),
    actions: one('.top-actions'), hero: one('#sec-home'),
    heroBody: one('.hero-body'), usage: one('.usage-block'),
    chart: one('.chart-wrap'), statGrid: one('.stat-grid'),
    userBlock: one('.user-block'), status: one('#statusPill'),
    subBox: one('.sub-box'), subRow: one('.sub-row'),
    copy: one('#copySubBtn'),
    sections: Object.fromEntries(secs.map(s => [s.id, s])),
    contentBottoms: {
      'sec-servers': contentBottom('sec-servers'),
      'sec-apps': contentBottom('sec-apps'),
      'sec-formats': contentBottom('sec-formats'),
    },
    maxServerRow: Math.max(0, ...rowWidths('#configList .config-item')),
    maxAppRow: Math.max(0, ...rowWidths('#appList .app-item')),
    maxFormatRow: Math.max(0, ...rowWidths('#formatList .format-item')),
    formatColumns: new Set(fmtItems.map(
      e => Math.round(e.getBoundingClientRect().x))).size,
    inline: [...document.querySelectorAll(
      '#appList .btn, #configList .btn, #formatList .btn')]
      .filter(visible).length,
  };
}
"""


def check_common(m, problems):
    if m["hscroll"]:
        problems.append("horizontal scroll")
    if m["overlaps"]:
        problems.append("overlap " + ",".join(m["overlaps"]))
    if m["inline"]:
        problems.append(f"{m['inline']} inline list buttons")
    shell, brand, actions = m["shell"], m["brand"], m["actions"]
    header_left = min(brand["x"], actions["x"])
    header_right = max(brand["r"], actions["r"])
    if abs(header_left - shell["x"]) > 2 or \
            abs(header_right - shell["r"]) > 2:
        problems.append(
            f"header edges {header_left:.0f}/{header_right:.0f} != "
            f"shell {shell['x']:.0f}/{shell['r']:.0f}")
    for label, width, cap in [
            ("server", m["maxServerRow"], 620),
            ("app", m["maxAppRow"], 520),
            ("format", m["maxFormatRow"], 360)]:
        if width > cap:
            problems.append(f"{label} row stretched {width:.0f}px")


def check_card_void(m, section_id, problems):
    sec = m["sections"].get(section_id)
    bottom = m["contentBottoms"].get(section_id)
    if sec and bottom is not None and sec["b"] - bottom > 40:
        problems.append(
            f"{section_id} void {sec['b'] - bottom:.0f}px below content")


def check_home(m, slug, problems):
    check_common(m, problems)
    hero, shell = m["hero"], m["shell"]
    if not hero or abs(hero["w"] - shell["w"]) > 2:
        problems.append("hero does not span shell")
        return
    body, usage = m["heroBody"], m["usage"]
    if abs(body["b"] - usage["b"]) > 40:
        problems.append(
            f"stats/chart bottoms differ {abs(body['b'] - usage['b']):.0f}px")
    if abs(m["chart"]["b"] - usage["b"]) > 40:
        problems.append("void below chart")
    if body["b"] - m["statGrid"]["b"] > 40:
        problems.append("void below stats")
    user, status = m["userBlock"], m["status"]
    badge_gap = max(user["x"] - status["r"], status["x"] - user["r"])
    if badge_gap > 24:
        problems.append(f"status badge isolated by {badge_gap:.0f}px")
    if m["copy"]["w"] > 320:
        problems.append(f"copy button stretched {m['copy']['w']:.0f}px")
    if m["subRow"]["w"] > 780:
        problems.append(f"link row stretched {m['subRow']['w']:.0f}px")
    if m["dir"] == "rtl":
        edge_gap = abs(m["subBox"]["r"] - body["r"])
    else:
        edge_gap = abs(m["subBox"]["x"] - body["x"])
    if edge_gap > 2:
        problems.append("link row not aligned to card edge")

    secs = m["sections"]
    if slug in TAB_THEMES:
        if m["formatColumns"] != 4:
            problems.append(
                f"tab-theme formats {m['formatColumns']} columns, want 4")
        fmt = secs.get("sec-formats")
        above = max([hero["b"]] + [secs[s]["b"] for s in
                    ("sec-note", "sec-notice") if s in secs])
        if fmt and fmt["y"] - above > 40:
            problems.append("void between hero and formats")
        check_card_void(m, "sec-formats", problems)
        return

    if m["formatColumns"] != 2:
        problems.append(f"formats {m['formatColumns']} columns, want 2")
    servers, apps, formats = (secs.get("sec-servers"), secs.get("sec-apps"),
                              secs.get("sec-formats"))
    if not servers or not apps or not formats:
        problems.append("servers/apps/formats section missing")
        return
    if abs(servers["y"] - apps["y"]) > 2:
        problems.append("servers/connect tops differ")
    if not 0 <= formats["y"] - servers["b"] <= 40:
        problems.append(
            f"void between servers/formats "
            f"{formats['y'] - servers['b']:.0f}px")
    if abs(apps["b"] - formats["b"]) > 40:
        problems.append(
            f"column bottoms differ {abs(apps['b'] - formats['b']):.0f}px")
    above = max([hero["b"]] + [secs[s]["b"] for s in
                ("sec-note", "sec-notice") if s in secs])
    if servers["y"] - above > 40:
        problems.append("void above servers/connect")
    for section_id in ("sec-servers", "sec-apps", "sec-formats"):
        check_card_void(m, section_id, problems)


def main():
    failures = 0
    cases = [(1920, 1080, "fa", "dark"), (1440, 900, "fa", "dark"),
             (1280, 800, "en", "light")]
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=CHROME,
            args=["--no-sandbox", "--disable-dev-shm-usage"])
        for slug in SLUGS:
            for width, height, lang, mode in cases:
                ctx = browser.new_context(
                    viewport={"width": width, "height": height})
                ctx.add_init_script(
                    f"localStorage.setItem('pg-lang','{lang}');"
                    f"localStorage.setItem('pg-mode','{mode}')")
                page = ctx.new_page()
                page.goto((ROOT / "templates" / slug / "index.html").as_uri()
                          + "?demo=1", wait_until="load")
                page.wait_for_timeout(600)
                problems = []
                check_home(page.evaluate(MEASURE), slug, problems)
                if slug in TAB_THEMES:
                    for tab, section_id in [
                            ("servers", "sec-servers"),
                            ("apps", "sec-apps")]:
                        page.evaluate(
                            """tab => {
                              const btn = document.querySelector(
                                '[data-section="' + tab + '"]') ||
                                document.querySelector(
                                  '[data-tab="' + tab + '"]');
                              if (btn) btn.click();
                            }""", tab)
                        page.wait_for_timeout(350)
                        m = page.evaluate(MEASURE)
                        tab_problems = []
                        check_common(m, tab_problems)
                        if section_id not in m["sections"]:
                            tab_problems.append(f"{section_id} not visible")
                        check_card_void(m, section_id, tab_problems)
                        problems += [f"{tab}: {x}" for x in tab_problems]
                ctx.close()
                status = "FAIL" if problems else "PASS"
                if problems:
                    failures += 1
                print(f"{status} {slug} {width} {lang} {mode}"
                      + (" — " + "; ".join(problems) if problems else ""))
        browser.close()
    print("\nALL DESKTOP LAYOUT TESTS PASSED" if not failures
          else f"\n{failures} FAILURES")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
