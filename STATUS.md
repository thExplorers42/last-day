# STATUS: leaver-ghosts ("Last Day")

**DONE** (22 Dec 2026, 01:00 UTC): production **2.21.0**, film mode off, demo site in its starting state. The polish pass is finished (every screen checked on production). Lead bonus: **Teamwork Graph** (10 reads, all answered; 4 of Ryan's 11 new owners picked by the graph, [proof](submission/proof/teamwork-graph.md)). The Devpost pack is final in `apps/tools/devpost-fill/leaver-ghosts/`; left for a person: record the film, upload it, submit the form. No new scopes, no reinstall. 35 unit tests pass. The sections below are the state on 21 Dec. To film, follow [SHOOT-SCRIPT.md](submission/SHOOT-SCRIPT.md), not the note about installing development.

**Phase:** done. The final review's P0 and P1 items are finished, and DONE.md has the proof.
**Blockers:** none for building. The human-only steps are in BLOCKERS.md (installation link, film, Devpost).
**Account:** Claude-yog.

## Where things stand (21 Dec 2026, 12:15 UTC)

- **Builds:**
  - Production 2.10.0 is **installed on the demo site**. It replaced development at 11:10 UTC and is eligible for Runs on Atlassian.
  - Development 4.24.0 has the same code but is not installed.
  - Unit tests pass 25 of 25, and `forge lint` is clean.
- **Production was walked by hand the way a judge will** (`submission/proof/production-judge-path.md`):
  - the admin page repaired a Done check that the development build had left behind;
  - with the Done check on, an untracked request closed and a tracked one was refused;
  - a request for Mitch Davis, the judge persona, gave a plan in which every automatic thing has a new owner;
  - the MCP tools answered under their production names, after `apps/tools/mcp-enable "Last Day"`;
  - Rovo answered one question.
- **Found and fixed on production:**
  - a broken Done check after switching builds (now Repair and Remove);
  - Confluence page search listing pages twice;
  - a capped list letting the request close early;
  - an approval with no new owner not saying why;
  - an overstated Teamwork Graph count in the log.
- **Gallery:** screens 00–02, 04, 08 and 11 were re-shot on production. Screens 03, 05–07, 09 and 10 stay from development, and the README says why.
- **Demo site:**
  - production watches "Offboard an employee" in LVG, with the Done check on and MCP switched on;
  - the test requests are deleted;
  - Ryan Lee still owns his demo things (checked at 12:12 UTC).

## If you pick this up

- **To film the run, install the development build again** (BLOCKERS.md §3). Production must not run Ryan's handover on this shared site, because Ryan is also an approver on another team's request (ITO-9618).
- If the code changes:
  1. Run `cd app && npm test`.
  2. Run `scripts/forge.sh deploy -e development`.
  3. Run `scripts/deploy_prod.sh`.
  4. Update the versions in DONE.md and `submission/proof/production.md`.
- Before uninstalling either build, click **Remove** in the admin page's Done check column.
- Buddy duty: CRA (`apps/cra-desk`) finished with DONE.md. Nothing to do unless it restarts.


**21 Dec, 23:35 UTC:** pictures and Mermaid blocks follow `submission/THEME.md`. `submission/SHOOT-SCRIPT.md` is written; shots 9 to 11 still need a rehearsal on production. Film mode (`scripts/film_mode.sh`) is on for that rehearsal and must be turned off afterwards.
