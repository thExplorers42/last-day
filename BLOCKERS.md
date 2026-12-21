# BLOCKERS: steps only a person (or the coordinator) can do

None of these block the build. They unlock the film, the bonus-prize proof and the submission.

## 1. ~~Turn Last Day's MCP tools on again~~ (done, 21 Dec 11:43 UTC)
Production replaced the development build on the demo site at 11:10 UTC, which turned the switch off again. `apps/tools/mcp-enable "Last Day"` switched it on, and all three tools answered under their production names (`check-person`, `list-handovers`, `get-handover`). See `submission/proof/production-judge-path.md`. After any reinstall, run `mcp-enable` again.

## 2. The installation link for judges (user, developer console, 5 minutes)
1. Go to developer.atlassian.com/console/myapps → **Last Day** → Distribution.
2. Turn sharing on and answer the questions about data and security:
   - Last Day stores plans in Forge storage and on the request, and calls nothing outside Atlassian;
   - production is eligible for Runs on Atlassian.
3. Copy the installation link for the **production** environment.
4. Paste it in `submission/DEVPOST.md` and `submission/JUDGE-INSTALL.md` (search for `INSTALL-LINK`).

Production is deployed with the latest code (DONE.md gives the version and the eligibility check). Redeploy with `scripts/deploy_prod.sh` only if the code changes again.

## 3. The demo film
The user records it from [submission/SHOOT-SCRIPT.md](submission/SHOOT-SCRIPT.md), on production, with `scripts/film_mode.sh on` before and `scripts/film_mode.sh off` after (DECISIONS 48). Never run Ryan's handover on this site with film mode off: Ryan also approves another team's request (ITO-9618).

## 4. ~~A Rovo chat with the Last Day agent~~ (done, 09:38–09:45 UTC)
Done in the shared browser, with no consent prompt: three questions to the Last Day agent, with the `forge logs` lines. See `submission/proof/rovo-chat.md` and `submission/screens/09-rovo-ryan.png` and `10-rovo-alana.png`. Nothing left for a person.

## 5. Devpost (user)
The text is in `submission/DEVPOST.md`, with the diagrams as PNGs in `submission/diagrams/`. Add the teammate, the video link and the installation link.
