#!/usr/bin/env bash
set -Eeuo pipefail

APP_NAME="AsistanPars"
APP_ID="asistanpars"
INSTALL_DIR="/opt/asistanpars"
BIN_PATH="/usr/local/bin/asistanpars"
DESKTOP_PATH="/usr/share/applications/asistanpars.desktop"
SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd -- "$SCRIPT_DIR/.." && pwd)"

info() {
  printf '\n[%s] %s\n' "$APP_NAME" "$1"
}

fail() {
  printf '\n[HATA] %s\n' "$1" >&2
  exit 1
}

install_available_package() {
  local candidate
  for candidate in "$@"; do
    if apt-cache show "$candidate" >/dev/null 2>&1; then
      $SUDO apt-get install -y "$candidate"
      return 0
    fi
  done
  fail "Gerekli paket bulunamadı: $*"
}

if [[ "${EUID}" -eq 0 ]]; then
  TARGET_USER="${SUDO_USER:-}"
  [[ -n "$TARGET_USER" && "$TARGET_USER" != "root" ]] ||
    fail "Kurucuyu normal kullanıcıyla ./scripts/install-pardus.sh şeklinde çalıştırın."
  SUDO=""
else
  TARGET_USER="${USER}"
  SUDO="sudo"
fi

TARGET_HOME="$(getent passwd "$TARGET_USER" | cut -d: -f6)"
[[ -n "$TARGET_HOME" && -d "$TARGET_HOME" ]] ||
  fail "Kullanıcı ev dizini bulunamadı."

ARCH="$(dpkg --print-architecture 2>/dev/null || uname -m)"
case "$ARCH" in
  amd64|x86_64) ;;
  *) fail "Bu sürüm Pardus 25 x86_64 içindir. Algılanan mimari: $ARCH" ;;
esac

info "Yönetici izni doğrulanıyor"
$SUDO -v

info "Önceki AsistanPars işlemi kapatılıyor"
$SUDO -u "$TARGET_USER" pkill -x asistanpars >/dev/null 2>&1 || true
for _attempt in 1 2 3 4 5; do
  $SUDO -u "$TARGET_USER" pgrep -x asistanpars >/dev/null 2>&1 || break
  sleep 1
done

info "Pardus sistem paketleri kuruluyor"
$SUDO apt-get update
$SUDO apt-get install -y \
  ca-certificates \
  libatk-bridge2.0-0 \
  libdrm2 \
  libgbm1 \
  libnss3 \
  libx11-xcb1 \
  libxcomposite1 \
  libxdamage1 \
  libxfixes3 \
  libxkbcommon0 \
  libxrandr2 \
  libxss1 \
  xdg-user-dirs

install_available_package libatk1.0-0t64 libatk1.0-0
install_available_package libcups2t64 libcups2
install_available_package libgtk-3-0t64 libgtk-3-0
install_available_package libasound2t64 libasound2

UNPACKED_DIR="$PROJECT_DIR/release/linux-unpacked"
if [[ ! -x "$UNPACKED_DIR/asistanpars" ]]; then
  info "Hazır paket bulunamadı; kaynak koddan derleme araçları kuruluyor"
  $SUDO apt-get install -y curl nodejs npm

  NODE_MAJOR="$(node --version | sed -E 's/^v([0-9]+).*/\1/')"
  if (( NODE_MAJOR < 18 )); then
    fail "Depodaki Node.js sürümü eski: $(node --version). Node.js 18 veya üzeri gerekiyor."
  fi

  info "Uygulama bağımlılıkları hazırlanıyor"
  cd "$PROJECT_DIR"
  npm install --no-audit --no-fund

  info "AsistanPars Pardus paketi oluşturuluyor"
  npm run package:dir
else
  info "Hazır Pardus paketi bulundu; yeniden derleme gerekmiyor"
fi

[[ -x "$UNPACKED_DIR/asistanpars" ]] ||
  fail "Derlenen uygulama bulunamadı: $UNPACKED_DIR/asistanpars"

info "Uygulama sabit dizine kuruluyor"
$SUDO rm -rf "$INSTALL_DIR"
$SUDO install -d -m 755 "$INSTALL_DIR"
$SUDO cp -a "$UNPACKED_DIR/." "$INSTALL_DIR/"
$SUDO install -m 644 "$PROJECT_DIR/assets/asistanpars.svg" \
  "$INSTALL_DIR/asistanpars.svg"
$SUDO install -m 644 "$PROJECT_DIR/assets/asistanpars.png" \
  "$INSTALL_DIR/asistanpars.png"
$SUDO ln -sfn "$INSTALL_DIR/asistanpars" "$BIN_PATH"

TMP_DESKTOP="$(mktemp)"
trap 'rm -f "$TMP_DESKTOP"' EXIT
sed \
  -e "s|@EXEC@|$INSTALL_DIR/asistanpars|g" \
  -e "s|@ICON@|$INSTALL_DIR/asistanpars.svg|g" \
  "$PROJECT_DIR/asistanpars.desktop.in" >"$TMP_DESKTOP"

$SUDO install -m 644 "$TMP_DESKTOP" "$DESKTOP_PATH"

info "Otomatik başlatma ve masaüstü kısayolu hazırlanıyor"
AUTOSTART_DIR="$TARGET_HOME/.config/autostart"
$SUDO -u "$TARGET_USER" mkdir -p "$AUTOSTART_DIR"
sed 's|^Exec=.*|Exec=/opt/asistanpars/asistanpars --hidden|' "$TMP_DESKTOP" |
  $SUDO -u "$TARGET_USER" tee "$AUTOSTART_DIR/asistanpars.desktop" >/dev/null

DESKTOP_DIR="$($SUDO -u "$TARGET_USER" xdg-user-dir DESKTOP 2>/dev/null || true)"
if [[ -z "$DESKTOP_DIR" || "$DESKTOP_DIR" == "$TARGET_HOME" ]]; then
  if [[ -d "$TARGET_HOME/Masaüstü" ]]; then
    DESKTOP_DIR="$TARGET_HOME/Masaüstü"
  else
    DESKTOP_DIR="$TARGET_HOME/Desktop"
  fi
fi
$SUDO -u "$TARGET_USER" mkdir -p "$DESKTOP_DIR"
$SUDO install -o "$TARGET_USER" -g "$TARGET_USER" -m 755 \
  "$TMP_DESKTOP" "$DESKTOP_DIR/AsistanPars.desktop"

command -v update-desktop-database >/dev/null 2>&1 &&
  $SUDO update-desktop-database /usr/share/applications || true

info "Kurulum tamamlandı"
printf 'Uygulamalar menüsünden AsistanPars’ı açabilirsiniz.\n'
printf 'Komut: asistanpars\n'
