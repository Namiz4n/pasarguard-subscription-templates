#!/usr/bin/env python3
"""Build the 10 single-file PasarGuard subscription templates.

Sources (edit these):
    src/template.html   HTML skeleton + Jinja data-embedding block
    src/base.css        shared structure
    src/themes/*.css    one personality per design
    src/qr.js           local QR encoder (no external QR API)
    src/assets.js       embedded PasarGuard logo + app icons (data URIs)
    src/core.js         shared app logic (data, i18n, rendering)

Outputs (generated, committed in place):
    templates/<slug>/index.html   self-contained, no build step for users
    templates/<slug>/README.md
    index.html                    preview gallery (links use ?demo=1)

Usage:  python3 tools/build.py
"""
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "src"

THEMES = [
    dict(slug="bento", name="Bento", name_fa="بنتو",
         desc="Native iPhone-app feel on one scrolling page: large title, grouped lists, glass surfaces, no tab bar.",
         desc_fa="حس اپ نیتیو آیفون در یک صفحهٔ اسکرولی: تیتر بزرگ، لیست‌های گروهی، سطوح شیشه‌ای، بدون نوار تب.",
         modes=["dark", "light"], default="dark", c1="#0a84ff", c2="#5e5ce6"),
    dict(slug="aurora", name="Aurora", name_fa="آرورا",
         desc="Top segmented control navigation, light, violet gradient hero with ring.",
         desc_fa="ناوبری سگمنت بالای صفحه، روشن، هیروی گرادیانی بنفش با حلقهٔ حجم.",
         modes=["light", "dark"], default="light", c1="#5b5bd6", c2="#0096c7"),
    dict(slug="midnight", name="Midnight", name_fa="نیمه‌شب",
         desc="True-black OLED, huge ring; list rows open detail sheets.",
         desc_fa="مشکی خالص OLED با حلقهٔ بزرگ؛ ردیف‌ها شیت جزئیات باز می‌کنند.",
         modes=["dark"], default="dark", c1="#000000", c2="#30d158"),
    dict(slug="liquid", name="Liquid", name_fa="لیکویید",
         desc="Floating tab bar, iPhone column, blue gradient hero sheet.",
         desc_fa="نوار تب شناور، ستون شبیه آیفون، هیروی گرادیانی آبی.",
         modes=["light", "dark"], default="light", c1="#0a84ff", c2="#5e5ce6"),
    dict(slug="neon", name="Ocean", name_fa="اقیانوس",
         desc="Scroll-spy section chips (sidebar on desktop), deep navy, progress hero.",
         desc_fa="چیپ‌های بخش با اسکرول‌اسپای (سایدبار در دسکتاپ)، سرمه‌ای عمیق، نوار حجم.",
         modes=["dark", "light"], default="dark", c1="#0f1e36", c2="#38bdf8"),
    dict(slug="royal", name="Jade", name_fa="یشم",
         desc="Wallet-style stacked cards, teal and cream, centered ring.",
         desc_fa="کارت‌های روی هم به سبک کیف پول، فیروزه‌ای و کرم، حلقهٔ مرکزی.",
         modes=["light", "dark"], default="light", c1="#0f766e", c2="#b45309"),
    dict(slug="minimal", name="Minimal", name_fa="مینیمال",
         desc="Editorial single column, no cards, big type, text-link nav.",
         desc_fa="تک‌ستون ادیتوریال، بدون کارت، تایپوگرافی درشت، ناوبری متنی.",
         modes=["light", "dark"], default="light", c1="#ffffff", c2="#1c1c1e"),
    dict(slug="rgb", name="Graphite", name_fa="گرافیت",
         desc="Compact dark dashboard, two columns on desktop, accordion on mobile.",
         desc_fa="داشبورد تیرهٔ جمع‌وجور، دو ستون در دسکتاپ، آکاردئون در موبایل.",
         modes=["dark", "light"], default="dark", c1="#1d1e23", c2="#ff9f0a"),
    dict(slug="nature", name="Sage", name_fa="مریم‌گلی",
         desc="Calm home rows open servers/apps as bottom sheets, sage and cream.",
         desc_fa="ردیف‌های خانه سرورها و برنامه‌ها را به‌صورت شیت پایین باز می‌کنند؛ مریم‌گلی و کرم.",
         modes=["light", "dark"], default="light", c1="#3f7d4e", c2="#8a9a5b"),
    dict(slug="orbit", name="Indigo", name_fa="نیلی",
         desc="Sticky pill nav, deep indigo ring hero, horizontal snap cards.",
         desc_fa="ناوبری قرصی چسبان، هیروی حلقه‌ای نیلی عمیق، کارت‌های افقی اسنپ.",
         modes=["dark", "light"], default="dark", c1="#191938", c2="#a5b4fc"),
]

TEMPLATE_README = """# {name} — PasarGuard subscription template

{desc}

**Persian:** {desc_fa}

- Single self-contained `index.html` — no build step, no CDN, no third-party requests.
- Persian/English toggle (RTL/LTR, Jalali dates in Persian), {modes_text}.
- Traffic ring/bar, expiry & days left, announcement banner, subscription
  copy + locally generated QR, searchable server list with per-config
  copy/QR, WireGuard `.conf` download, recent-usage chart.
- Built-in app catalog with real icons and one-tap import (v2rayNG, Happ,
  Hiddify, sing-box, NekoBox, Streisand, FoXray, Shadowrocket, V2Box,
  v2rayN, NekoRay) grouped by platform; panel-defined apps take precedence.
- Per-user note and subscription details (group, owner, created date,
  traffic reset, device/IP limits) shown when the panel provides them.
- Official PasarGuard logo embedded inline.
- Preview without a panel: open `index.html?demo=1`.

## Install

One-line: `curl -fsSL https://raw.githubusercontent.com/Namiz4n/pasarguard-subscription-templates/main/install.sh | sudo bash -s -- {slug}`

### Manual

```bash
sudo mkdir -p /var/lib/pasarguard/templates/subscription
sudo cp index.html /var/lib/pasarguard/templates/subscription/index.html
```

Then make sure `/opt/pasarguard/.env` contains:

```ini
CUSTOM_TEMPLATES_DIRECTORY="/var/lib/pasarguard/templates/"
SUBSCRIPTION_PAGE_TEMPLATE="subscription/index.html"
```

Then open a subscription link — no panel restart needed.

## Branding

Edit the `DEFAULT_BRAND` block at the top of `index.html`
(`name`, `subtitle`, `logoUrl`, `supportUrl`, `accent`).

See the repository root README for full details.
"""


def read(path):
    return path.read_text(encoding="utf-8")


def build():
    skeleton = read(SRC / "template.html")
    base_css = read(SRC / "base.css")
    qr_js = read(SRC / "qr.js")
    core_js = read(SRC / "core.js")
    assets_js = read(SRC / "assets.js")

    # Jinja safety: shared sources must not contain template syntax,
    # otherwise the panel's Jinja2 rendering would break.
    for label, text in [("base.css", base_css), ("qr.js", qr_js), ("core.js", core_js),
         ("assets.js", assets_js)]:
        for token in ("{{", "{%", "{#"):
            if token in text:
                sys.exit(f"ERROR: {label} contains Jinja token {token!r}")

    built = []
    for theme in THEMES:
        theme_css = read(SRC / "themes" / f"{theme['slug']}.css")
        for token in ("{{", "{%", "{#"):
            if token in theme_css:
                sys.exit(f"ERROR: theme {theme['slug']} contains Jinja token {token!r}")
        html = (skeleton
                .replace("__SLUG__", theme["slug"])
                .replace("__TITLE__", f"{theme['name']} · PasarGuard")
                .replace("__DEFAULT_MODE__", theme["default"])
                .replace("__MODES__", json.dumps(theme["modes"]))
                .replace("/*__BASE_CSS__*/", lambda_safe(base_css))
                .replace("/*__THEME_CSS__*/", lambda_safe(theme_css))
                .replace("/*__QR_JS__*/", lambda_safe(qr_js))
                .replace("/*__ASSETS_JS__*/", lambda_safe(assets_js))
                .replace("/*__CORE_JS__*/", lambda_safe(core_js)))
        out_dir = ROOT / "templates" / theme["slug"]
        out_dir.mkdir(parents=True, exist_ok=True)
        out_file = out_dir / "index.html"
        out_file.write_text(html, encoding="utf-8")
        modes_text = ("dark/light modes" if len(theme["modes"]) > 1
                      else f"{theme['modes'][0]} mode by design")
        (out_dir / "README.md").write_text(
            TEMPLATE_README.format(modes_text=modes_text, **theme), encoding="utf-8")
        built.append((theme["slug"], out_file.stat().st_size))
        print(f"built templates/{theme['slug']}/index.html  ({out_file.stat().st_size/1024:.1f} KiB)")

    write_gallery()
    print(f"built index.html (gallery) — {len(built)} templates")
    return built


def lambda_safe(text):
    """str.replace replacement is literal already; keep as identity helper
    so accidental re.sub-style escapes never creep in."""
    return text


def write_gallery():
    cards = []
    for i, th in enumerate(THEMES, 1):
        cards.append(f"""    <a class="card" href="templates/{th['slug']}/index.html?demo=1">
      <span class="swatch" style="background:linear-gradient(130deg,{th['c1']},{th['c2']})"></span>
      <span class="num">{i:02d}</span>
      <strong>{th['name']}</strong>
      <span class="fa" dir="rtl" lang="fa">{th['name_fa']}</span>
      <p>{th['desc']}</p>
      <p class="fa-desc" dir="rtl" lang="fa">{th['desc_fa']}</p>
      <span class="open">Open demo · مشاهدهٔ پیش‌نمایش ←</span>
    </a>""")
    html = """<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>PasarGuard Subscription Templates — Gallery</title>
<style>
  :root{color-scheme:dark}
  *{box-sizing:border-box}
  body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,Tahoma,sans-serif;
       background:#0a0c14;color:#eef1fa;line-height:1.6}
  header{max-width:1180px;margin:0 auto;padding:56px 20px 8px;text-align:center}
  h1{font-size:clamp(28px,5vw,44px);margin:0 0 10px;letter-spacing:-.02em}
  header p{color:#9aa5c4;max-width:720px;margin:0 auto}
  .grid{max-width:1180px;margin:0 auto;padding:34px 20px 60px;display:grid;gap:18px;
        grid-template-columns:repeat(auto-fill,minmax(300px,1fr))}
  .card{display:block;text-decoration:none;color:inherit;background:#12172a;
        border:1px solid rgba(255,255,255,.09);border-radius:22px;padding:22px;position:relative;
        transition:transform .18s ease,border-color .18s ease}
  .card:hover{transform:translateY(-4px);border-color:rgba(255,255,255,.3)}
  .swatch{display:block;height:110px;border-radius:14px;margin-bottom:18px}
  .num{position:absolute;top:34px;inset-inline-start:36px;font-weight:800;font-size:14px;
       background:rgba(0,0,0,.45);color:#fff;padding:3px 11px;border-radius:999px}
  .card strong{font-size:20px}
  .card .fa{color:#9aa5c4;margin-inline-start:8px}
  .card p{color:#aeb8d4;margin:10px 0 0;font-size:14.5px}
  .card .fa-desc{font-size:14px}
  .open{display:inline-block;margin-top:16px;font-weight:700;color:#8fd8ff}
  footer{text-align:center;color:#77819f;padding:0 20px 44px;font-size:14px}
  @media (prefers-reduced-motion:reduce){.card{transition:none}}
</style>
</head>
<body>
<header>
  <h1>PasarGuard Subscription Templates</h1>
  <p>Ten original, single-file subscription-page designs. Every demo below runs
     with mock data (<code>?demo=1</code>) — no panel needed. Persian/English,
     RTL/LTR, local QR codes, zero third-party requests.</p>
  <p dir="rtl" lang="fa">ده قالب اورجینال تک‌فایلی برای صفحهٔ اشتراک پاسارگارد؛
     پیش‌نمایش‌ها با دادهٔ نمایشی اجرا می‌شوند و به پنل نیاز ندارند.</p>
</header>
<main class="grid">
""" + "\n".join(cards) + """
</main>
<footer>Each template is one self-contained <code>index.html</code> — see README.md for install instructions.</footer>
</body>
</html>
"""
    (ROOT / "index.html").write_text(html, encoding="utf-8")


if __name__ == "__main__":
    build()
