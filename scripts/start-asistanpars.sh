#!/usr/bin/env bash
set -Eeuo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd -- "$SCRIPT_DIR/.." && pwd)"

cd "$PROJECT_DIR"

if [[ ! -d node_modules ]]; then
  printf '[AsistanPars] Bağımlılıklar kuruluyor\n'
  npm install
fi

if [[ ! -d dist ]]; then
  printf '[AsistanPars] Arayüz derleniyor\n'
  npm run build
fi

exec npm start

