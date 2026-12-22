#!/usr/bin/env bash
# Usage: scripts/site.sh METHOD PATH [JSON_BODY]
#   PATH starting with "/" goes to the demo site; PATH starting with "https://api.atlassian.com/" goes there.
# Reads FORGE_EMAIL, FORGE_API_TOKEN and FORGE_TEST_SITE (the site host) from an env file at runtime:
# LAST_DAY_ENV, or by default codegeist-context/.env next to the apps folder. Never prints credentials;
# redacts the site host in output.
set -euo pipefail
ENV_FILE="${LAST_DAY_ENV:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)/codegeist-context/.env}"
set -a; source "$ENV_FILE"; set +a
M="$1"; P="$2"; B="${3:-}"
case "$P" in https://*) URL="$P";; *) URL="https://$FORGE_TEST_SITE$P";; esac
ARGS=(-sS -u "$FORGE_EMAIL:$FORGE_API_TOKEN" -X "$M" -H 'Accept: application/json' -w '\n__HTTP %{http_code}\n')
if [ -n "$B" ]; then ARGS+=(-H 'Content-Type: application/json' --data "$B"); fi
if [ -n "${SITE_HEADER:-}" ]; then ARGS+=(-H "$SITE_HEADER"); fi  # one extra header, for the GraphQL gateway
curl "${ARGS[@]}" "$URL" | sed -e "s#$FORGE_TEST_SITE#<site>#g" -e "s#$FORGE_EMAIL#<me>#g"
