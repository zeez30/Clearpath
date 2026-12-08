#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
if [ ! -d node_modules ]; then
  echo "Installing dependencies on this computer (requires internet access once)..."
  npm install
fi
npm run dev
