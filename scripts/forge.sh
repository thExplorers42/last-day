#!/usr/bin/env bash
# Runs the Forge CLI for this app with the credentials from the context pack .env.
# - Never prints credentials: site hostnames and e-mail addresses are masked in the output.
# - Write @SITE in an argument to pass the demo site hostname without typing it.
# - FORGE_APP_ID from the shared .env is ignored on purpose: this app has its own id in app/manifest.yml.
set -euo pipefail
ENV_FILE="${LAST_DAY_ENV:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)/codegeist-context/.env}"
set -a; source "$ENV_FILE"; set +a
unset FORGE_APP_ID
export npm_config_cache="${TMPDIR:-/tmp}/last-day-npm-cache"
SITE="${FORGE_TEST_SITE#https://}"; SITE="${SITE%/}"
args=()
for a in "$@"; do args+=("${a//@SITE/$SITE}"); done
cd "$(dirname "$0")/../app"
set +e
mise exec node@24 -- forge "${args[@]}" 2>&1 | sed -E -e 's/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/<email>/g' -e 's/[a-z0-9-]+\.atlassian\.net/<site>/g'
exit "${PIPESTATUS[0]}"
