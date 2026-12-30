# Bento — PasarGuard subscription template

Native iPhone-app feel on one scrolling page: large title, grouped lists, glass surfaces, no tab bar.

**Persian:** حس اپ نیتیو آیفون در یک صفحهٔ اسکرولی: تیتر بزرگ، لیست‌های گروهی، سطوح شیشه‌ای، بدون نوار تب.

- Single self-contained `index.html` — no build step, no CDN, no third-party requests.
- Persian/English toggle (RTL/LTR, Jalali dates in Persian), dark/light modes.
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

One-line: `curl -fsSL https://raw.githubusercontent.com/Namiz4n/pasarguard-subscription-templates/main/install.sh | sudo bash -s -- bento`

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
