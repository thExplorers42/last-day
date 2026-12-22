#!/usr/bin/env bash
# Filming on the shared demo site with the PRODUCTION install.
#   scripts/film_mode.sh on    limit production to our own projects (LVG, LVG2) and space (LVG), then deploy
#   scripts/film_mode.sh off   put the demo data back in its starting state, then remove the limit and deploy
#   scripts/film_mode.sh check show whether the limit is set, and whether the demo data is in its starting state
# The limit applies to every production install, so keep it on only while filming (DECISIONS 48).
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
case "${1:-}" in
  on)
    "$HERE/forge.sh" variables set -e production LD_DEMO_SCOPE 'jira:LVG,LVG2;confluence:LVG'
    "$HERE/deploy_prod.sh"
    echo "Film mode is ON. Run 'scripts/film_mode.sh off' when you finish." ;;
  off)
    python3 "$HERE/prod_reset.py"  # first, so no scheduled handover is left when the limit goes
    "$HERE/forge.sh" variables unset -e production LD_DEMO_SCOPE
    "$HERE/deploy_prod.sh"
    "$HERE/forge.sh" variables list -e production
    echo "Film mode is OFF." ;;
  check)
    "$HERE/forge.sh" variables list -e production
    python3 "$HERE/prod_reset.py" --check ;;
  *) sed -n '2,6p' "$0"; exit 2 ;;
esac
