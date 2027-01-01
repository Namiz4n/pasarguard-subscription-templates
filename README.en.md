<p align="center">
  <img src="screenshots/pasarguard-logo.svg" alt="PasarGuard" width="120" height="120">
</p>

# PasarGuard Subscription Templates

Ten simple, minimalist subscription-page templates for the [PasarGuard](https://github.com/PasarGuard) panel. Each template is one self-contained `index.html`: no CDN, no external fonts, no third-party requests. The official PasarGuard logo and real app icons are embedded inline.

**[فارسی](README.md)**

## Templates

Each number matches the installer menu. Click any image to open it at full quality.

### 1. [Bento](templates/bento/) — Single scrolling page, no tab bar

[<img src="screenshots/bento-preview.svg?v=3" width="1000" alt="bento preview">](screenshots/bento-preview.svg)

### 2. [Aurora](templates/aurora/) — Top segmented control

[<img src="screenshots/aurora-preview.svg?v=3" width="1000" alt="aurora preview">](screenshots/aurora-preview.svg)

### 3. [Midnight](templates/midnight/) — True black, detail bottom sheets

[<img src="screenshots/midnight-preview.svg?v=3" width="1000" alt="midnight preview">](screenshots/midnight-preview.svg)

### 4. [Liquid](templates/liquid/) — Floating tab bar, narrow mobile column

[<img src="screenshots/liquid-preview.svg?v=3" width="1000" alt="liquid preview">](screenshots/liquid-preview.svg)

### 5. [Ocean](templates/neon/) — Section chips, desktop sidebar

[<img src="screenshots/neon-preview.svg?v=3" width="1000" alt="neon preview">](screenshots/neon-preview.svg)

### 6. [Jade](templates/royal/) — Stacked wallet cards, teal and cream

[<img src="screenshots/royal-preview.svg?v=3" width="1000" alt="royal preview">](screenshots/royal-preview.svg)

### 7. [Minimal](templates/minimal/) — No cards, big type, hairlines

[<img src="screenshots/minimal-preview.svg?v=3" width="1000" alt="minimal preview">](screenshots/minimal-preview.svg)

### 8. [Graphite](templates/rgb/) — Compact dashboard, mobile accordion

[<img src="screenshots/rgb-preview.svg?v=3" width="1000" alt="rgb preview">](screenshots/rgb-preview.svg)

### 9. [Sage](templates/nature/) — Calm home, servers/apps in bottom sheets

[<img src="screenshots/nature-preview.svg?v=3" width="1000" alt="nature preview">](screenshots/nature-preview.svg)

### 10. [Indigo](templates/orbit/) — Deep indigo, horizontal snap cards

[<img src="screenshots/orbit-preview.svg?v=3" width="1000" alt="orbit preview">](screenshots/orbit-preview.svg)

## Install with the universal installer

Run this on the panel server and pick a template number from the menu (1 = Bento):

```bash
curl -fsSL https://raw.githubusercontent.com/Namiz4n/pasarguard-subscription-templates/main/install.sh | sudo bash
```

The installer downloads the chosen template, backs up the previous one and applies the required `/opt/pasarguard/.env` settings. **No panel restart is needed** — the template applies immediately. Direct install by number works too: `install.sh 1`, and `install.sh --update` updates the installed template.

## Features (all designs)

- Simple, minimalist design: grouped inset lists, rounded cards, a distinct layout and navigation per design, high-contrast readable text.
- **Built-in app catalog with real icons and one-tap import**: v2rayNG, Happ, Hiddify, sing-box, NekoBox (Android); Streisand, Happ, sing-box, FoXray, Shadowrocket, V2Box (iOS); v2rayN, Hiddify, NekoRay (Windows); Streisand, Hiddify, sing-box, FoXray (macOS). Panel-defined apps take precedence and the rest are filled in from the catalog. The user's OS is auto-detected.
- Official PasarGuard logo in every template header.
- **Persian / English** toggle with full RTL/LTR; Persian by default with **Jalali** expiry dates.
- Subscription status, used/remaining traffic (including unlimited / never-expires), days left, low-data and near-expiry warnings.
- Per-user note as a standalone card; last connection and device capacity in the home card; day/week usage chart; next-plan / activation / auto-delete notices — each shown only when the panel provides it.
- **Subscription formats**: Links, Links (Base64), Xray, WireGuard, sing-box, Clash, Clash Meta and Outline, each with copy, QR and download.
- Support button (complete URLs only), panel profile title, and panel-app tutorial / recommended badge / preferred format.
- Panel announcement banner, subscription-link copy and **on-device QR**.
- Searchable server list with protocol labels, per-config copy/QR and WireGuard `.conf` download.
- Recent-usage chart (when the panel provides data), refresh button, responsive on mobile/tablet/desktop.
