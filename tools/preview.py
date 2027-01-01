#!/usr/bin/env python3
"""Compose product-style preview banners for all 10 templates.

Each banner (2200x1141, full-bleed): themed gradient background,
template name + Persian tagline top-center, desktop browser mockup
with a phone mockup overlapping in front.
Outputs screenshots/<slug>-preview.png and an SVG wrapper embedding it
(screenshots/<slug>-preview.svg) for GitHub upload.

Requires: playwright + pillow (workspace venv .venv-shots), headless chrome.
Usage: .venv-shots/bin/python tools/preview.py [slug ...]
"""
import base64
import os
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "screenshots"
SHOTS = Path("/tmp/preview-shots")
CHROME = os.environ.get(
    "CHROME_BIN",
    str(Path.home() / "workspace/.puppeteer/chrome-headless-shell/"
        "linux-159.0.8154.112/chrome-headless-shell-linux64/chrome-headless-shell"),
)

# slug, name, fa tagline, (bg_top, bg_bottom, accent, text, muted, pattern)
TEMPLATES = [
    ("bento", "Bento", "یک صفحهٔ اسکرولی، تیتر بزرگ، لیست گروهی",
     ((11, 13, 18), (23, 26, 33), (10, 132, 255), (245, 247, 250), (169, 180, 198), "dots")),
    ("aurora", "Aurora", "منوی انتخابی بالای صفحه، هیروی بنفش",
     ((226, 230, 250), (240, 238, 252), (91, 91, 214), (25, 27, 46), (86, 93, 125), "dots")),
    ("midnight", "Midnight", "مشکی خالص، شیت جزئیات، حلقهٔ بزرگ",
     ((0, 0, 0), (16, 16, 18), (48, 209, 88), (245, 245, 247), (167, 167, 179), "dots")),
    ("liquid", "Liquid", "نوار تب شناور، هیروی آبی",
     ((219, 232, 252), (232, 226, 252), (10, 132, 255), (16, 24, 40), (82, 96, 122), "dots")),
    ("neon", "Ocean", "چیپ بخش و سایدبار، سرمه‌ای عمیق",
     ((8, 17, 32), (15, 30, 54), (56, 189, 248), (238, 246, 255), (168, 190, 216), "dots")),
    ("royal", "Jade", "کارت‌های روی هم، فیروزه‌ای و کرم",
     ((240, 236, 224), (246, 243, 236), (15, 118, 110), (29, 43, 40), (92, 107, 99), "dots")),
    ("minimal", "Minimal", "ادیتوریال، بدون کارت، تایپ درشت",
     ((255, 255, 255), (245, 245, 247), (28, 28, 30), (29, 29, 31), (95, 95, 102), "rules")),
    ("rgb", "Graphite", "داشبورد جمع‌وجور، آکاردئون موبایل",
     ((19, 20, 23), (29, 30, 35), (255, 159, 10), (245, 245, 247), (173, 175, 184), "dots")),
    ("nature", "Sage", "شیت پایین از ردیف‌های خانه",
     ((233, 240, 224), (241, 245, 236), (63, 125, 78), (33, 48, 31), (87, 104, 90), "dots")),
    ("orbit", "Indigo", "ناوبری قرصی، کارت‌های افقی",
     ((14, 14, 36), (25, 25, 56), (165, 180, 252), (241, 241, 253), (182, 184, 221), "dots")),
]

FONT_LATIN = "/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf"
FONT_LATIN_MED = "/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf"
FONT_FA = "/usr/share/fonts/truetype/noto/NotoKufiArabic-Bold.ttf"
FONT_FA_REG = "/usr/share/fonts/truetype/noto/NotoSansArabic-Regular.ttf"

W, H = 2200, 1141



def shoot_panels(browser, slug):
    url = (ROOT / "templates" / slug / "index.html").as_uri() + "?demo=1"
    style = ("html{scroll-behavior:auto !important} #announce{display:none !important} "
             ".topbar{background:var(--bg) !important; backdrop-filter:none !important; "
             "-webkit-backdrop-filter:none !important}")
    dests = {}
    ctx = browser.new_context(
        viewport={"width": 390, "height": 844}, device_scale_factor=3,
        is_mobile=True, has_touch=True, locale="fa-IR", color_scheme="dark",
    )
    page = ctx.new_page()
    page.goto(url, wait_until="load", timeout=30000)
    page.add_style_tag(content=style)
    page.wait_for_timeout(1900)
    page.evaluate("window.scrollTo(0,0)")
    page.wait_for_timeout(500)
    dests["mobile"] = SHOTS / f"{slug}-mobile.png"
    page.screenshot(path=str(dests["mobile"]))
    ctx.close()
    ctx = browser.new_context(
        viewport={"width": 1440, "height": 900}, device_scale_factor=2,
        locale="fa-IR", color_scheme="dark",
    )
    page = ctx.new_page()
    page.goto(url, wait_until="load", timeout=30000)
    page.add_style_tag(content=style)
    page.wait_for_timeout(1900)
    page.evaluate("window.scrollTo(0,0)")
    page.wait_for_timeout(500)
    dests["desktop"] = SHOTS / f"{slug}-desktop.png"
    page.screenshot(path=str(dests["desktop"]))
    ctx.close()
    return dests


def gradient(size, top, bottom):
    img = Image.new("RGB", size, top)
    draw = ImageDraw.Draw(img)
    for y in range(size[1]):
        t = y / max(size[1] - 1, 1)
        draw.line([(0, y), (size[0], y)],
                  fill=tuple(int(top[i] + (bottom[i] - top[i]) * t) for i in range(3)))
    return img


def add_glow(img, center, radius, color, alpha=90):
    glow = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(glow)
    x, y = center
    d.ellipse([x - radius, y - radius, x + radius, y + radius], fill=color + (alpha,))
    glow = glow.filter(ImageFilter.GaussianBlur(radius // 2))
    img.paste(Image.alpha_composite(img.convert("RGBA"), glow).convert("RGB"), (0, 0))


def add_pattern(img, kind, color):
    overlay = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    c = color + (26,)
    if kind == "dots":
        for x in range(60, W, 72):
            for y in range(50, H, 72):
                d.ellipse([x, y, x + 4, y + 4], fill=c)
    elif kind == "grid":
        for x in range(0, W, 56):
            d.line([(x, 0), (x, H)], fill=c, width=1)
        for y in range(0, H, 56):
            d.line([(0, y), (W, y)], fill=c, width=1)
    elif kind == "diag":
        for x in range(-H, W, 64):
            d.line([(x, H), (x + H, 0)], fill=c, width=2)
    elif kind == "diamond":
        s = 96
        for cx in range(0, W + s, s):
            for cy in range(0, H + s, s):
                d.polygon([(cx, cy - s // 2), (cx + s // 2, cy), (cx, cy + s // 2),
                           (cx - s // 2, cy)], outline=c, width=1)
    elif kind == "rules":
        for y in range(90, H, 118):
            d.line([(0, y), (W, y)], fill=color + (20,), width=1)
    elif kind == "stars":
        import random
        rnd = random.Random(42)
        for _ in range(340):
            x, y = rnd.randrange(W), rnd.randrange(H)
            r = rnd.choice([1, 1, 2, 2, 3])
            d.ellipse([x, y, x + r, y + r], fill=(255, 255, 255, rnd.randrange(70, 200)))
    return Image.alpha_composite(img.convert("RGBA"), overlay).convert("RGB")


def rounded_panel(path, width):
    img = Image.open(path).convert("RGB")
    height = round(img.height * width / img.width)
    img = img.resize((width, height), Image.LANCZOS)
    mask = Image.new("L", img.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, width, height], radius=46, fill=255)
    return img, mask


def compose(slug, name, tagline, theme, shots, index):
    top, bottom, accent, text, muted, pattern = theme
    img = gradient((W, H), top, bottom)
    add_glow(img, (W // 2, 60), 600, accent, alpha=66)
    add_glow(img, (180, H - 40), 460, accent, alpha=36)
    add_glow(img, (W - 180, H - 40), 460, accent, alpha=36)
    img = add_pattern(img, pattern, accent)
    draw = ImageDraw.Draw(img)

    # badge pill
    badge = f"PASARGUARD SUBSCRIPTION TEMPLATE · {index:02d}"
    f_badge = ImageFont.truetype(FONT_LATIN, 26)
    tw = draw.textlength(badge, font=f_badge)
    bx0, by0 = (W - tw) // 2 - 30, 44
    draw.rounded_rectangle([bx0, by0, bx0 + tw + 60, by0 + 52], radius=26, fill=accent)
    lum = 0.299 * accent[0] + 0.587 * accent[1] + 0.114 * accent[2]
    draw.text((W // 2, by0 + 26), badge, font=f_badge,
              fill=(16, 18, 24) if lum > 150 else (255, 255, 255), anchor="mm")
    # title + Persian tagline
    draw.text((W // 2, 168), name, font=ImageFont.truetype(FONT_LATIN, 96),
              fill=text, anchor="mm")
    draw.text((W // 2, 240), tagline, font=ImageFont.truetype(FONT_FA, 40),
              fill=muted, anchor="mm", direction="rtl", language="fa")

    def shadow(x, y, w, h, r, blur=30, alpha=130):
        nonlocal img
        layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        ImageDraw.Draw(layer).rounded_rectangle(
            [x + 8, y + 22, x + w + 8, y + h + 22], radius=r, fill=(0, 0, 0, alpha))
        layer = layer.filter(ImageFilter.GaussianBlur(blur))
        img = Image.alpha_composite(img.convert("RGBA"), layer).convert("RGB")

    # desktop browser mockup (bottom cropped by canvas = full-bleed feel)
    dx, dy, dw = 132, 292, 1540
    chrome_h = 46
    desk, dmask = rounded_panel(shots["desktop"], dw)
    dh = chrome_h + desk.height
    shadow(dx, dy, dw, dh, 26, blur=34, alpha=140)
    # window body
    body = Image.new("RGB", (dw, dh), top)
    body.paste(desk, (0, chrome_h))
    bmask = Image.new("L", (dw, dh), 0)
    ImageDraw.Draw(bmask).rounded_rectangle([0, 0, dw, dh], radius=26, fill=255)
    img.paste(body, (dx, dy), bmask)
    draw = ImageDraw.Draw(img)
    # chrome bar
    dark_chrome = sum(top) < 420
    bar = (24, 27, 38) if dark_chrome else (238, 240, 245)
    draw.rounded_rectangle([dx, dy, dx + dw, dy + chrome_h], radius=26, fill=bar)
    draw.rectangle([dx, dy + chrome_h - 26, dx + dw, dy + chrome_h], fill=bar)
    for i, c in enumerate([(255, 95, 87), (254, 188, 46), (40, 200, 64)]):
        cx = dx + 34 + i * 34
        draw.ellipse([cx - 9, dy + chrome_h // 2 - 9, cx + 9, dy + chrome_h // 2 + 9], fill=c)
    # URL pill
    url_text = "panel.example.com/sub/demo"
    f_url = ImageFont.truetype(FONT_LATIN_MED, 23)
    uw = draw.textlength(url_text, font=f_url) + 56
    ux = dx + (dw - uw) // 2
    draw.rounded_rectangle([ux, dy + 9, ux + uw, dy + chrome_h - 9], radius=14,
                           fill=(40, 44, 60) if dark_chrome else (226, 230, 238))
    draw.text((dx + dw // 2, dy + chrome_h // 2), url_text, font=f_url,
              fill=(210, 216, 232) if dark_chrome else (90, 98, 115), anchor="mm")
    draw.rounded_rectangle([dx, dy, dx + dw - 1, dy + dh - 1], radius=26,
                           outline=accent + (120,), width=2)

    # phone mockup overlapping in front
    pw = 438
    phone, pmask = rounded_panel(shots["mobile"], pw)
    px, py = W - pw - 110, 196
    shadow(px, py, pw, phone.height, 54, blur=36, alpha=160)
    img.paste(phone, (px, py), pmask)
    draw = ImageDraw.Draw(img)
    draw.rounded_rectangle([px, py, px + pw - 1, py + phone.height - 1], radius=54,
                           outline=accent + (150,), width=3)
    dest = OUT / f"{slug}-preview.png"
    img.save(dest, optimize=True)
    # SVG wrapper embedding a high-quality JPEG — full-bleed, no transparency,
    # renders on GitHub and uploads as text far smaller than base64 PNG.
    import io
    buf = io.BytesIO()
    img.save(buf, "JPEG", quality=90, optimize=True, progressive=True)
    b64 = base64.b64encode(buf.getvalue()).decode()
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" '
           f'viewBox="0 0 {W} {H}"><image width="{W}" height="{H}" '
           f'href="data:image/jpeg;base64,{b64}"/></svg>')
    (OUT / f"{slug}-preview.svg").write_text(svg)
    print(dest.name, dest.stat().st_size // 1024, "KB png,",
          len(svg) // 1024, "KB svg")
    return dest


def main():
    wanted = sys.argv[1:] or [t[0] for t in TEMPLATES]
    OUT.mkdir(exist_ok=True)
    SHOTS.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=CHROME,
            args=["--no-sandbox", "--disable-dev-shm-usage", "--hide-scrollbars",
                  "--force-color-profile=srgb"],
        )
        for i, (slug, name, tagline, theme) in enumerate(TEMPLATES, 1):
            if slug not in wanted:
                continue
            shots = shoot_panels(browser, slug)
            compose(slug, name, tagline, theme, shots, i)
        browser.close()


if __name__ == "__main__":
    main()
