#!/usr/bin/env bash
# Round 2 of the public Jira measurement (open-only counts, component leads, project-lead details).
# One subshell per host so the per-host 1.1 s spacing is kept while hosts run in parallel.
set -u
cd "$(dirname "$0")/../.."
P=(python3 -I research/scripts/public_jira_probe.py)
L=research/raw/public-jira/_run2.log
: > "$L"
run() { local iid="$1" mode="$2"; { "${P[@]}" components "$iid" $mode; "${P[@]}" leads "$iid"; "${P[@]}" search "$iid"; } >> "$L" 2>&1; }
run atlassian --paged &
run mongodb --paged &
run mariadb "" &
run whamcloud --paged &
run reactos --paged &
run jenkins --paged &
run xwiki --paged &
wait
"${P[@]}" summarize >> "$L" 2>&1
echo "done; requests used: $(cat research/raw/public-jira/_request_count)" >> "$L"
