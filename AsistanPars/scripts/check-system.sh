#!/usr/bin/env bash
set -Eeuo pipefail

APP_NAME="AsistanPars"
MIN_NODE_MAJOR=18

info() {
  printf '\n[%s] %s\n' "$APP_NAME" "$1"
}

fail() {
  printf '\n[HATA] %s\n' "$1" >&2
  exit 1
}

info "Sistem denetleniyor"

ARCH="$(dpkg --print-architecture 2>/dev/null || uname -m)"
case "$ARCH" in
  amd64|x86_64) ;;
  *) fail "Bu paket Pardus 25 x86_64 içindir. Algılanan mimari: $ARCH" ;;
esac

if [[ -r /etc/os-release ]]; then
  # shellcheck disable=SC1091
  . /etc/os-release
  printf 'Dağıtım: %s\n' "${PRETTY_NAME:-Bilinmiyor}"
else
  fail "/etc/os-release okunamadı."
fi

printf 'Mimari: %s\n' "$ARCH"
printf 'Masaüstü: %s\n' "${XDG_CURRENT_DESKTOP:-Bilinmiyor}"

for command_name in sudo apt-get npm node dpkg; do
  if command -v "$command_name" >/dev/null 2>&1; then
    printf 'Hazır: %s\n' "$command_name"
  else
    printf 'Kurulacak/eksik: %s\n' "$command_name"
  fi
done

if command -v node >/dev/null 2>&1; then
  NODE_MAJOR="$(node --version | sed -E 's/^v([0-9]+).*/\1/')"
  printf 'Node.js: %s\n' "$(node --version)"
  if (( NODE_MAJOR < MIN_NODE_MAJOR )); then
    printf 'Uyarı: Node.js %s veya üzeri gerekiyor.\n' "$MIN_NODE_MAJOR"
  fi
fi

info "Denetim tamamlandı"

