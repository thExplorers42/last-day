# BLOCKERS: steps only a person (or the coordinator) can do

None of these block the build. They unlock the film, the bonus-prize proof and the submission.

## 1. Turn Last Day's MCP tools on again (coordinator, 1 minute)
The fresh-install test (21 Dec, 08:43 UTC) uninstalled and reinstalled Last Day, and that turned the admin switch off. The MCP endpoint now answers: "App … is not allowed to expose its tools over the external MCP endpoint on this site. An admin must enable…".

- **Where:** admin.atlassian.com → Apps → Sites → (demo site) → Connected apps → **Last Day** → View app details → "Expose tools to MCP-compatible apps" → Enable.
- **Then check:** `node apps/tools/mcp-client/client.mjs https://mcp.atlassian.com/forge/318cbe77-0726-4a08-bb1a-9c1f1d3f95e8 list` should list `check-person_development`, `list-handovers_development` and `get-handover_development`.
- **Needed for:** the MCP shot in the film only. The real MCP calls and their `forge logs` lines were already captured before the reinstall (`submission/proof/mcp-tools.md`).

## 2. The installation link for judges (user, developer console, 5 minutes)
1. Go to developer.atlassian.com/console/myapps → **Last Day** → Distribution.
2. Turn sharing on and answer the questions about data and security:
   - Last Day stores plans in Forge storage and on the request, and calls nothing outside Atlassian;
   - production is eligible for Runs on Atlassian.
3. Copy the installation link for the **production** environment.
4. Paste it in `submission/DEVPOST.md` and `submission/JUDGE-INSTALL.md` (search for `INSTALL-LINK`).

Production 2.0.0 is deployed. Before sharing the link, `scripts/deploy_prod.sh` deploys the latest code (DONE.md says which version matches development).

## 3. The demo film (coordinator, per FINISH-PLAN)
- The script and shot list are in `submission/DEMO-SCRIPT.md`.
- Before filming, run `scripts/demo_reset.py`. It is safe to run any number of times.
- **Privacy:** the shared account's display name appears in a few places. Crop or blur it:
  - the receipt and closing note ("started by …", "Ticked by …");
  - Atlassian's own user picker;
  - the request's history.

  The panel itself says "you" to the person viewing it.
- **Panel:** on the demo site the panel already opens by itself on tracked requests ("Show for all work items" is set).

## 4. A Rovo chat with the Last Day agent (proof for the Agents bonus)
I will try this in the shared browser myself. If Rovo asks for consent or a sign-in, it needs a person:
1. Open Rovo chat (Ask Rovo) → Agents → **Last Day**.
2. Ask "What would break if Alana Grant left today?" (read-only), then "Which handovers are coming up?".
3. Save `forge logs -e development --since 15m` lines that show `action check-person: ok` into `submission/proof/rovo-chat.md`.

## 5. Devpost (user)
The text is in `submission/DEVPOST.md`, with the diagrams as PNGs in `submission/diagrams/`. Add the teammate, the video link and the installation link.
