#!/usr/bin/env bash
set -Eeuo pipefail

if [[ "${EUID}" -eq 0 ]]; then
  TARGET_USER="${SUDO_USER:-}"
  SUDO=""
else
  TARGET_USER="${USER}"
  SUDO="sudo"
fi

TARGET_HOME="$(getent passwd "$TARGET_USER" | cut -d: -f6)"
DESKTOP_DIR="$(sudo -u "$TARGET_USER" xdg-user-dir DESKTOP 2>/dev/null || true)"

printf '[AsistanPars] Çalışan uygulama kapatılıyor\n'
if [[ -n "$TARGET_USER" ]]; then
  $SUDO -u "$TARGET_USER" pkill -x asistanpars >/dev/null 2>&1 || true
fi

printf '[AsistanPars] Uygulama kaldırılıyor\n'
$SUDO rm -f \
  /usr/local/bin/asistanpars \
  /usr/share/applications/asistanpars.desktop
$SUDO rm -rf /opt/asistanpars

if [[ -n "$TARGET_HOME" ]]; then
  rm -f "$TARGET_HOME/.config/autostart/asistanpars.desktop"
fi
if [[ -n "$DESKTOP_DIR" && "$DESKTOP_DIR" != "$TARGET_HOME" ]]; then
  rm -f "$DESKTOP_DIR/AsistanPars.desktop"
fi

printf '[AsistanPars] Kaldırma tamamlandı. Kişisel not ve ayarlar korunmuştur.\n'
