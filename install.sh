#!/usr/bin/env bash
# PasarGuard subscription templates — universal installer
# One installer for all templates: pick a number from the menu and it
# downloads that template from GitHub and installs it for PasarGuard.
# No panel restart is needed; the new template applies immediately.
#
# Usage:
#   curl -fsSL https://raw.githubusercontent.com/Namiz4n/pasarguard-subscription-templates/main/install.sh | sudo bash
#   curl -fsSL .../install.sh | sudo bash -s -- 1        # pick by number (1 = Bento)
#   curl -fsSL .../install.sh | sudo bash -s -- bento    # pick by name
#   sudo bash install.sh --update                        # re-download current template
set -euo pipefail

REPO="Namiz4n/pasarguard-subscription-templates"
DEST_DIR="/var/lib/pasarguard/templates/subscription"
DEST="$DEST_DIR/index.html"
STATE_FILE="$DEST_DIR/.template-name"
ENV_FILE="/opt/pasarguard/.env"

SLUGS=(bento aurora midnight liquid neon royal minimal rgb nature orbit)
NAMES=("Bento" "Aurora" "Midnight" "Liquid" "Ocean"
       "Jade" "Minimal" "Graphite" "Sage" "Indigo")
DESCS=("Single scrolling page, large title, grouped lists"
       "Top segmented control, light, violet gradient hero"
       "True-black OLED, detail sheets, huge ring"
       "Floating tab bar, narrow mobile column, blue hero"
       "Scroll-spy chips / desktop sidebar, deep navy"
       "Wallet card stack, teal and cream"
       "Editorial, no cards, big type, text nav"
       "Compact dashboard, accordion on mobile"
       "Bottom sheets from home rows, sage and cream"
       "Pill nav, indigo ring, horizontal snap cards")

SLUG=""
for arg in "$@"; do
  case "$arg" in
    --yes|-y) ;;  # accepted for compatibility; nothing to confirm
    --update)
      if [ -f "$STATE_FILE" ]; then SLUG="$(cat "$STATE_FILE")"; fi
      if [ -z "$SLUG" ]; then
        echo "No installed template recorded yet; run the menu first." >&2; exit 1
      fi ;;
    --help|-h)
      echo "Usage: install.sh [number|slug] [--update]"
      for i in "${!SLUGS[@]}"; do
        printf "  %2d) %-10s %s\n" "$((i + 1))" "${SLUGS[$i]}" "${NAMES[$i]}"
      done
      exit 0 ;;
    *) SLUG="$arg" ;;
  esac
done

# Numeric argument -> slug
if [[ "$SLUG" =~ ^[0-9]+$ ]]; then
  if [ "$SLUG" -ge 1 ] && [ "$SLUG" -le "${#SLUGS[@]}" ]; then
    SLUG="${SLUGS[$((SLUG - 1))]}"
  else
    echo "Number must be between 1 and ${#SLUGS[@]}." >&2; exit 1
  fi
fi

if [ -z "$SLUG" ]; then
  echo "=============================================="
  echo "  PasarGuard Subscription Templates"
  echo "  Choose a template:"
  echo "=============================================="
  for i in "${!SLUGS[@]}"; do
    printf "  %2d) %-16s %s\n" "$((i + 1))" "${NAMES[$i]}" "${DESCS[$i]}"
  done
  echo "   0) Exit"
  if [ -r /dev/tty ]; then
    read -r -p "Enter template number [1]: " choice < /dev/tty || choice=""
  else
    echo "No terminal available; pass a number, e.g. install.sh 1" >&2
    exit 1
  fi
  choice="${choice:-1}"
  if [ "$choice" = "0" ]; then echo "Cancelled."; exit 0; fi
  if [[ "$choice" =~ ^[0-9]+$ ]] && [ "$choice" -ge 1 ] && [ "$choice" -le "${#SLUGS[@]}" ]; then
    SLUG="${SLUGS[$((choice - 1))]}"
  else
    SLUG="$choice"
  fi
fi

NAME=""
for i in "${!SLUGS[@]}"; do [ "${SLUGS[$i]}" = "$SLUG" ] && NAME="${NAMES[$i]}"; done
if [ -z "$NAME" ]; then
  echo "Unknown template '$SLUG'. Valid: ${SLUGS[*]}" >&2
  exit 1
fi

TMP="$(mktemp)"
trap 'rm -f "$TMP"' EXIT

URL="https://raw.githubusercontent.com/$REPO/main/templates/$SLUG/index.html"
echo "==> Downloading $NAME template from GitHub..."
AUTH=()
if [ -n "${GITHUB_TOKEN:-}" ]; then
  AUTH=(-H "Authorization: Bearer $GITHUB_TOKEN")
fi
if ! curl -fsSL "${AUTH[@]}" "$URL" -o "$TMP"; then
  echo "Download failed. Check your connection and try again." >&2
  exit 1
fi

if [ ! -s "$TMP" ] || ! grep -q "DEFAULT_BRAND" "$TMP"; then
  echo "Downloaded file looks invalid; aborting without changes." >&2
  exit 1
fi

STAMP="$(date +%Y%m%d%H%M%S)"
mkdir -p "$DEST_DIR"
if [ -f "$DEST" ]; then
  cp "$DEST" "$DEST.bak-$STAMP"
  echo "==> Previous template backed up: $DEST.bak-$STAMP"
fi
install -m 644 "$TMP" "$DEST"
echo "$SLUG" > "$STATE_FILE"
echo "==> $NAME template installed: $DEST"

set_env() {
  local key="$1" value="$2"
  if grep -q "^${key}=" "$ENV_FILE" 2>/dev/null; then
    sed -i "s|^${key}=.*|${key}=\"${value}\"|" "$ENV_FILE"
  else
    echo "${key}=\"${value}\"" >> "$ENV_FILE"
  fi
}

if [ -f "$ENV_FILE" ]; then
  cp "$ENV_FILE" "$ENV_FILE.bak-$STAMP"
  set_env "CUSTOM_TEMPLATES_DIRECTORY" "/var/lib/pasarguard/templates/"
  set_env "SUBSCRIPTION_PAGE_TEMPLATE" "subscription/index.html"
  echo "==> $ENV_FILE updated (backup: $ENV_FILE.bak-$STAMP)"
else
  echo "!! $ENV_FILE not found. Add these two lines manually:"
  echo '   CUSTOM_TEMPLATES_DIRECTORY="/var/lib/pasarguard/templates/"'
  echo '   SUBSCRIPTION_PAGE_TEMPLATE="subscription/index.html"'
fi

echo "Done. Open a subscription link to see the $NAME template."
