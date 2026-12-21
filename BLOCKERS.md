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

## 3. The demo film (coordinator, per FINISH-PLAN)
- The script and shot list are in `submission/DEMO-SCRIPT.md`.
- **The demo site now runs the production build (2.6.0), and production must not run Ryan's handover there.** Production has no demo limit, and Ryan Lee is also an approver on another team's request (ITO-9618), so a run would change it. `scripts/demo_reset.py` also needs the development harness. To film the run:
  1. In Jira settings > Apps > Last Day, click **Remove** in the Done check column (or Jira refuses "Mark as done" in LVG after the uninstall; decision 35).
  2. `scripts/forge.sh uninstall -e production --site @SITE --product jira --non-interactive` (Confluence goes with it), then `scripts/forge.sh install -e development --site @SITE --product jira --non-interactive --confirm-scopes` and the same with `--product confluence`. The development variables (`LD_DEMO_SCOPE`, `LD_DEMO_PROTECT`, `LD_HARNESS_KEY`) are still set. Development 4.24.0 is already deployed with the same code as production 2.6.0.
  3. On the admin page, turn on Watch for "Offboard an employee" in People Ops (LVG) and click **Add Done check** (or **Repair**). Run `apps/tools/mcp-enable "Last Day"` for the MCP shot.
  4. Run `scripts/demo_reset.py`, then film. It is safe to run any number of times.
  5. Afterwards, put production back the same way (Remove, uninstall, `forge install -e production`, Watch, Add Done check, `mcp-enable`).
- The screens and proof already cover everything before a run on production, so filming the run on the development build is honest: the film's captions or the description should say so.
- **Privacy:** the shared account's display name appears in a few places. Crop or blur it:
  - the receipt and closing note ("started by …", "Ticked by …");
  - Atlassian's own user picker;
  - the request's history.

  The panel itself says "you" to the person viewing it.
- **Panel:** after an install, open the panel once on a tracked request and choose ••• > "Show for all work items", so it opens by itself.

## 4. ~~A Rovo chat with the Last Day agent~~ (done, 09:38–09:45 UTC)
Done in the shared browser, with no consent prompt: three questions to the Last Day agent, with the `forge logs` lines. See `submission/proof/rovo-chat.md` and `submission/screens/09-rovo-ryan.png` and `10-rovo-alana.png`. Nothing left for a person.

## 5. Devpost (user)
The text is in `submission/DEVPOST.md`, with the diagrams as PNGs in `submission/diagrams/`. Add the teammate, the video link and the installation link.
