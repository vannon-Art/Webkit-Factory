#!/bin/bash
# Batch-Push Store-Paket nach factory-assets, braucht GitHub-Token (Contents write)
set -e
: "${GITHUB_TOKEN:?Token fehlt}"
git clone https://x-access-token:${GITHUB_TOKEN}@github.com/vannon-Art/factory-assets.git /tmp/factory-assets
cp -r references/* /tmp/factory-assets/references/ 2>/dev/null || true
cd /tmp/factory-assets && git add -A && git commit -m "Store: Szenen-Referenzen als Kandidaten, Bausteine statt fertige Panels" && git push
