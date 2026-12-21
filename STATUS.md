# STATUS: leaver-ghosts ("Last Day")

**Phase:** done. All eight phases are finished, and DONE.md has the proof.
**Blockers:** none for building. The human-only steps are in BLOCKERS.md (MCP switch, installation link, film, Devpost).
**Account:** Claude-yog.

## Where things stand (21 Dec 2026, 10:05 UTC)
- **Builds:** development 4.22.0 is installed on the demo site; production 2.2.0 has the same code and is eligible for Runs on Atlassian. Unit tests pass 24 of 24. `forge lint` is clean.
- **Tested:**
  - the fresh install;
  - the golden journey, again on the final build;
  - the edge cases and the scheduler;
  - a real Rovo chat and real MCP calls, with `forge logs` proof in `submission/proof/`.
- **Last fixes:** approved owners now stay fixed at the last check (DECISIONS 20). The agent says who ticked the checks (30). The admin page says "project" (18). The scan logs its Teamwork Graph use.
- **Submission kit:** README with diagrams and ten screens, plus JUDGE-INSTALL, DEVPOST, DEMO-SCRIPT and ARCHITECTURE in `submission/`.
- **Demo site:** reset to the film's starting state at 10:01 UTC. Ryan owns his things again and no request for him is open.

## If you pick this up
- Before filming, run `python3 scripts/demo_reset.py`. DEMO-SCRIPT.md has the shot list.
- If the code changes, run `cd app && npm test`, then `scripts/forge.sh deploy -e development`, then `scripts/deploy_prod.sh`. Update the versions in DONE.md and `submission/proof/production.md`.
- Buddy duty: CRA (`apps/cra-desk`) finished with DONE.md; nothing to do unless it restarts.

_Last updated: 2026-12-21 ~10:05 UTC_
