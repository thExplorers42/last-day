#!/usr/bin/env bash
# Calls the development harness (app/src/dev/harness.js) and prints its JSON answer.
# Usage: scripts/harness.sh <op> ['{"json":"fields"}']
#   scripts/harness.sh ping
#   scripts/harness.sh req '{"path":"/rest/api/3/myself"}'
#   scripts/harness.sh req '{"product":"confluence","path":"/wiki/api/v2/spaces?limit=5"}'
# "@ME" in the JSON becomes the account id of the API-token user (looked up once, never printed).
# Needs .secrets/harness.key (same value as LD_HARNESS_KEY in the development environment) and
# .secrets/url-dev-harness (from: forge webtrigger create). Both are git-ignored.
# Output is masked: the site host and e-mail addresses never reach the terminal.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
SECRETS="$HERE/../.secrets"
op="$1"; extra="${2:-}"; [[ -z "$extra" ]] && extra='{}'
if [[ "$extra" == *"@ME"* ]]; then
  if [[ ! -s "$SECRETS/me-account-id" ]]; then
    "$HERE/site.sh" GET /rest/api/3/myself | sed '/^__HTTP/d' | jq -r '.accountId' > "$SECRETS/me-account-id"
  fi
  extra="${extra//@ME/$(cat "$SECRETS/me-account-id")}"
fi
body="$(jq -c --arg op "$op" '. + {op: $op}' <<< "$extra")"
ENV_FILE="${LAST_DAY_ENV:-$(cd "$HERE/../../.." && pwd)/codegeist-context/.env}"
HOST="$(set -a; source "$ENV_FILE"; set +a; h="${FORGE_TEST_SITE#https://}"; printf '%s' "${h%/}")"
mask() { sed -E -e "s/${HOST//./\\.}/<site>/g" -e 's/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/<email>/g'; }
curl -sS --max-time 150 -X POST -H "x-ld-harness: $(tr -d '\n' < "$SECRETS/harness.key")" -H 'Content-Type: application/json' \
  --data "$body" -w '\n' "$(cat "$SECRETS/url-dev-harness")" | mask
