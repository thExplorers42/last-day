#!/usr/bin/env bash
# Deploys Last Day to the production environment with the production manifest
# (scripts/prod_manifest.py: no development harness, no user-event recorder).
# app/manifest.yml is swapped for the deploy and always put back, even if the deploy fails.
#   scripts/deploy_prod.sh            lint, then deploy to production
#   scripts/deploy_prod.sh --lint     lint the production manifest only
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
APP="$HERE/../app"
BACKUP="$(mktemp -t last-day-manifest)"
cp "$APP/manifest.yml" "$BACKUP"
restore() { cp "$BACKUP" "$APP/manifest.yml"; rm -f "$BACKUP"; }
trap restore EXIT
python3 "$HERE/prod_manifest.py" > "$APP/manifest.yml.next"
mv "$APP/manifest.yml.next" "$APP/manifest.yml"
"$HERE/forge.sh" lint -e production
[[ "${1:-}" == "--lint" ]] && exit 0
"$HERE/forge.sh" deploy -e production --non-interactive
"$HERE/forge.sh" eligibility -e production || true
