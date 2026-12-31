#!/usr/bin/env python3
"""Desktop layout checks for all 10 templates (headless Chromium).

Regression guard for the broken desktop grid: account card must span
the full shell, section cards must not overlap or stretch empty,
format rows must not span the page, no inline action buttons in
lists, and no horizontal scroll — at 1440 fa/RTL/dark and
1280 en/LTR/light.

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
  const secs = [...document.querySelectorAll('.grid > section')]
    .filter(e => !e.hidden && getComputedStyle(e).display !== 'none'
      && getComputedStyle(e).position !== 'fixed'
      && getComputedStyle(e).visibility !== 'hidden')
    .map(e => { const r = e.getBoundingClientRect();
      return { id: e.id, x: r.x, y: r.y + scrollY, w: r.width,
               h: r.height, b: r.bottom + scrollY, r: r.right }; });
  const overlaps = [];
  for (let i = 0; i < secs.length; i++)
    for (let j = i + 1; j < secs.length; j++) {
      const a = secs[i], b = secs[j];
      const ox = Math.min(a.r, b.r) - Math.max(a.x, b.x);
      const oy = Math.min(a.b, b.b) - Math.max(a.y, b.y);
      if (ox > 2 && oy > 2) overlaps.push(a.id + '/' + b.id);
    }
  const byId = Object.fromEntries(secs.map(s => [s.id, s]));
  const fmt = [...document.querySelectorAll('#formatList .format-item')]
    .filter(e => e.offsetParent !== null)
    .map(e => e.getBoundingClientRect().width);
  return {
    hscroll: document.documentElement.scrollWidth > innerWidth + 1,
    overlaps,
    shell: document.querySelector('.shell').getBoundingClientRect().width,
    hero: byId['sec-home'] ? byId['sec-home'].w : 0,
    servers: byId['sec-servers'] || null,
    apps: byId['sec-apps'] || null,
    maxFormatRow: fmt.length ? Math.max(...fmt) : 0,
    inline: [...document.querySelectorAll(
      '#appList .btn, #configList .btn, #formatList .btn')]
      .filter(e => e.offsetParent !== null).length,
  };
}
"""


def main():
    failures = 0
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=CHROME,
            args=["--no-sandbox", "--disable-dev-shm-usage"])
        for slug in SLUGS:
            for width, height, lang, mode in [
                    (1440, 900, "fa", "dark"), (1280, 800, "en", "light")]:
                ctx = browser.new_context(
                    viewport={"width": width, "height": height})
                ctx.add_init_script(
                    f"localStorage.setItem('pg-lang','{lang}');"
                    f"localStorage.setItem('pg-mode','{mode}')")
                page = ctx.new_page()
                page.goto((ROOT / "templates" / slug / "index.html").as_uri()
                          + "?demo=1", wait_until="load")
                page.wait_for_timeout(800)
                m = page.evaluate(MEASURE)
                ctx.close()
                problems = []
                if m["hscroll"]:
                    problems.append("horizontal scroll")
                if m["overlaps"]:
                    problems.append("overlap " + ",".join(m["overlaps"]))
                if m["inline"]:
                    problems.append(f"{m['inline']} inline list buttons")
                if abs(m["hero"] - m["shell"]) > 2:
                    problems.append(
                        f"hero {m['hero']:.0f} != shell {m['shell']:.0f}")
                if m["maxFormatRow"] > 400:
                    problems.append(
                        f"format row stretched {m['maxFormatRow']:.0f}px")
                if slug not in TAB_THEMES:
                    s, a = m["servers"], m["apps"]
                    if not s or not a:
                        problems.append("servers/apps section missing")
                    elif abs(s["y"] - a["y"]) > 2:
                        problems.append("servers/apps not on one row")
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
