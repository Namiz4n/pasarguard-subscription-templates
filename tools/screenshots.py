#!/usr/bin/env python3
"""Render preview screenshots for all templates (desktop + mobile) and a collage.

Requires: playwright + pillow (workspace venv .venv-shots) and a Chromium binary.
Usage: PLAYWRIGHT_BROWSERS_PATH=... .venv-shots/bin/python tools/screenshots.py [slug ...]
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "screenshots"
import os
CHROME = os.environ.get(
    "CHROME_BIN",
    str(Path.home() / "workspace/.puppeteer/chrome-headless-shell/"
        "linux-159.0.8154.112/chrome-headless-shell-linux64/chrome-headless-shell"),
)

TEMPLATES = [
    ("aurora", "Aurora Glass"),
    ("bento", "Bento Pro"),
    ("midnight", "OLED Midnight"),
    ("liquid", "Liquid Mobile"),
    ("neon", "Cyber Neon"),
    ("royal", "Persian Royal"),
    ("minimal", "Swiss Minimal"),
    ("rgb", "Gaming RGB"),
    ("nature", "Calm Nature"),
    ("orbit", "Orbit Space"),
]


def shoot(browser, slug, width, height, dsf, dest, mobile=False):
    ctx = browser.new_context(
        viewport={"width": width, "height": height},
        device_scale_factor=dsf,
        is_mobile=mobile,
        has_touch=mobile,
        locale="fa-IR",
        color_scheme="dark",
    )
    page = ctx.new_page()
    url = (ROOT / "templates" / slug / "index.html").as_uri() + "?demo=1"
    page.goto(url, wait_until="load", timeout=30000)
    page.wait_for_timeout(1800)
    page.screenshot(path=str(dest))
    ctx.close()
    print(dest.name, dest.stat().st_size // 1024, "KB")


def optimize(path, max_kb=600):
    """Re-save PNG optimized; if still large, quantize to 256 colors."""
    img = Image.open(path).convert("RGB")
    img.save(path, optimize=True)
    if path.stat().st_size > max_kb * 1024:
        img.quantize(colors=256, method=Image.MEDIANCUT).save(path, optimize=True)
    print("  ->", path.name, path.stat().st_size // 1024, "KB", img.size)


def collage():
    cols, rows = 2, 5
    thumb_w, thumb_h, label_h, pad = 640, 400, 44, 16
    W = cols * thumb_w + (cols + 1) * pad
    H = rows * (thumb_h + label_h) + (rows + 1) * pad
    sheet = Image.new("RGB", (W, H), (16, 18, 24))
    draw = ImageDraw.Draw(sheet)
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 26)
    except OSError:
        font = ImageFont.load_default()
    for i, (slug, name) in enumerate(TEMPLATES):
        img = Image.open(OUT / f"{slug}.png").convert("RGB")
        img.thumbnail((thumb_w, thumb_h), Image.LANCZOS)
        x = pad + (i % cols) * (thumb_w + pad)
        y = pad + (i // cols) * (thumb_h + label_h + pad)
        sheet.paste(img, (x + (thumb_w - img.width) // 2, y))
        draw.text((x + 6, y + thumb_h + 8), name, fill=(235, 238, 245), font=font)
    dest = OUT / "collage.png"
    sheet.save(dest, optimize=True)
    if dest.stat().st_size > 900 * 1024:
        sheet.quantize(colors=256, method=Image.MEDIANCUT).save(dest, optimize=True)
    print("collage.png", dest.stat().st_size // 1024, "KB", sheet.size)


def main():
    wanted = sys.argv[1:] or [s for s, _ in TEMPLATES]
    OUT.mkdir(exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=CHROME,
            args=["--no-sandbox", "--disable-dev-shm-usage", "--hide-scrollbars",
                  "--force-color-profile=srgb"],
        )
        for slug, _name in TEMPLATES:
            if slug not in wanted:
                continue
            shoot(browser, slug, 1280, 800, 1, OUT / f"{slug}.png")
            shoot(browser, slug, 390, 844, 2, OUT / f"{slug}-mobile.png", mobile=True)
        browser.close()
    for slug in wanted:
        optimize(OUT / f"{slug}.png")
        optimize(OUT / f"{slug}-mobile.png")
    if len(wanted) == len(TEMPLATES):
        collage()


if __name__ == "__main__":
    main()
