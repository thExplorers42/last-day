# Demo film: Last Day (story brief, beats and shot list)

> **Replaced by [SHOOT-SCRIPT.md](SHOOT-SCRIPT.md)** (new interface, filmed on production). Kept for reference.

The film is a real screen recording of the live app on the Codegeist demo site, with narration. Production follows the `hackathon-demo-video` skill. Target length: 2:50, under 3:00.

**Last Day in one line (checked against the code):**
1. When HR raises an "Offboard an employee" request, Last Day finds what the person owns that others depend on, and picks a new owner for each thing from evidence.
2. Once a Jira admin schedules it, it hands everything over at 5:30 pm on the last working day, in the person's time zone, and follows date changes.
3. It verifies each change from the new owner's side, and keeps the request from closing until nothing is left.

## Story brief: the six answers

1. **Whose moment?** Ryan Lee's last week at a payments team. HR has raised his offboarding request: laptop back, account off at six on his last day. The feeling is the quiet dread of an IT admin who knows something always breaks the morning after, and never knows what.
2. **Why do today's options fail?** Offboarding covers accounts and laptops. Nobody owns the question "what does this person own that other people depend on?". The tools that can transfer things need someone to remember to run them, on the right day. So the team finds out when something breaks:
   > "something breaks, team raises a request, we fix that one."

   That quote is real (r/jira, 2026).
3. **The insight a viewer repeats:** *The request already knows the deadline.* The last working day is on it, so the handover should run itself that evening, check its own work, and keep the request open until nothing is left. "Don't clean up after people leave. Hand over on their last day."
4. **What makes it real:**
   - Everything on screen runs live on a real Jira Service Management site: the real Done-check error, a real receipt, and real Teamwork Graph evidence.
   - One measured number: on Atlassian's own public Jira, 22 of 56 projects still name a deactivated account as project lead (cosmetic there; where the lead is also the default assignee, Jira stops creating work items). We measured it on 21 Dec 2026; the method is in `research/GHOST-OWNERSHIP.md`.
5. **The one example, start to finish:** Ryan's request. It covers:
   - the plan in seconds (14 things, each with a new owner and the reason);
   - one click to schedule;
   - "Mark as done" refused;
   - HR moving his last day (the twist);
   - the run that finds the dashboard he made in his notice period, hands everything over and verifies it;
   - the receipt, the ticks, and Done.
6. **How does it end?** The morning after his last day. Ryan's team logs a payments bug, and it lands with Mitch, the new lead, as if nothing happened. Closing line: **"Ryan's last day ended at 5:30. Nothing else did."** Then the name: "Last Day, for Jira Service Management."

## Choices
- **Hook:** the lived moment, with the product's world on screen from the first frame (Ryan's request). The *when* (a handover that runs itself at 5:30 pm on his actual last day) is said and shown by 0:42, in beat 3. The twist (HR moves the date and nobody tells IT) lands in the middle third, at about 1:30, so it still surprises (DECISIONS 41).
- **Register and music:**
  - Calm and quietly tense at the start, resolving warm.
  - A soft, minimal pulse or piano; it lifts a little at the run and settles at the payoff.
  - No "startup" music.
- **Voice:** one calm, mid-depth voice with a neutral English accent, unhurried, like a colleague explaining. Not a presenter. Business teams are the audience, so it should sound like ops, not marketing.
- **Narration share:** about 60%. Let the product's own words carry the key frames by holding on them, with no talking over them:
  - "Not scheduled yet. If you schedule it, it runs Wed 23 Dec at 5:30 pm New York time."
  - Jira's "Transition failed" flag;
  - "Checked again: 1 new thing found (Q1 payments review)";
  - "Done. Everything has a new owner, and the request can be closed."
- **Tech in the story:** only where it is the reason a moment works. Teamwork Graph is the reason for "Edited this page 2 times", and MCP is how the deprovisioning agent asks before switching Ryan off. Everything else (modules, queues, storage) belongs in the README and Devpost text.
- **Nearest reference:** the Aevy short. It starts inside the problem, gives one insight that changes how you see it, and ends on the person, not the feature.

## Beats and shots

| # | Time | Beat | Line (spoken) | Picture (real, recorded on purpose) |
|---|---|---|---|---|
| 1 | 0:00–0:12 | The moment | "Ryan's last day is Wednesday. HR has raised the request. Laptop back, account off at six." | The request LVG-n "Ryan Lee" in the agent view. Hold on the Last working day field (Wed 23 Dec). The panel button is visible but closed. |
| 2 | 0:12–0:30 | The failure | "What's not on the request is what Ryan owns that his team depends on. Switch him off, and those things break quietly. Even on Atlassian's own public Jira, 22 of 56 projects are still led by accounts that were switched off. Harmless there, but where the lead is the default assignee, Jira stops creating work items." Caption: *"something breaks, team raises a request, we fix that one." (r/jira, 2026)* | Slow scroll over LVG2: the project page with Ryan as lead, the board, and the runbook pages in the LVG space. Optional real frame: a demo-site work item still assigned to "Former user" (for example ITO-9626; read-only). |
| 3 | 0:30–0:42 | The insight | "But the request already knows the deadline. So the handover should run itself, that evening, and prove it worked." | Open the **Ownership handover** panel. Hold on the first line: "Not scheduled yet. If you schedule it, it runs Wed 23 Dec at 5:30 pm New York time." |
| 4 | 0:42–1:12 | The plan, in seconds | "In seconds it finds fourteen things: the project that assigns new work to him, the filter behind the team's board, the runbooks, an approval waiting on him, his laptops. Each one gets a new owner, with the reason: Cassi edited this runbook twice, so it's hers. Mitch takes the project." | Scroll the groups: "Mitch Davis takes over…", "Kevin Campbell takes over…", "Cassi Owens takes over…". Pause on "Edited this page 2 times (Teamwork Graph contributor)" and "Resolved 3 of the 4 Card payments work items…". Show "For a person: Automation flows, laptops". |
| 5 | 1:12–1:25 | One click | "The admin checks it, and schedules it. Nothing changes before then." | **Schedule handover** → the confirm dialog lists the changes and "Wed 23 Dec, 5:30 pm New York time" → confirm → "Runs Wed 23 Dec at 5:30 pm New York time, scheduled by you." |
| 6 | 1:25–1:35 | It can't close early | (silence; let the flag speak) | Status → **Mark as done** → Jira's "Transition failed" flag: "Ryan Lee's handover has not run yet: 11 things still belong to Ryan…". |
| 7 | 1:35–1:55 | **The twist** | "Wednesday morning, HR moves Ryan's last day to Thursday. Nobody tells IT." … "Last Day does." | Edit the Last working day field to Thu 24 Dec. Wait for the panel line "Last working day changed from Wed 23 Dec to Thu 24 Dec… The handover moved to Thu 24 Dec at 5:30 pm New York time." |
| 8 | 1:55–2:25 | The run | "At five-thirty on his last day, it checks Ryan again and finds a dashboard he shared yesterday. Then it hands everything over, and checks each change as the new owner would see it." | The run: "Checking again what Ryan owns" → History "Checked again: 1 new thing found (Q1 payments review)" → "Mitch Davis took over 7 things", green **Handed over** lozenges, "Verified: Mitch Davis owns it. The LVG2 board still uses it." → the receipt as an internal note (top lines only). |
| 9 | 2:25–2:38 | Done, honestly | "Two things an app can't do: automation flows, and the laptops. A person ticks them, and the request can close." | Tick Automation flows and both laptops → "Done. Everything has a new owner, and the request can be closed." → Mark as done → **Done**. |
| 10 | 2:38–2:48 | Before the switch-off | "At six, IT's deprovisioning agent asks one question before switching Ryan off." | A terminal or Claude Code connected to Last Day's MCP endpoint: `check-person` "Ryan Lee" → "safeToDeactivate": true, with the receipt summary. (Optional, if time allows: Rovo chat "What would break if Alana Grant left today?" → "Not yet: Alana Grant owns at least … things".) |
| 11 | 2:48–3:00 | Payoff | "The next morning, Ryan's team logs a payments bug. It lands with Mitch. Nobody notices a thing." … "Ryan's last day ended at 5:30. Nothing else did." "Last Day, for Jira Service Management." | Create a work item in Payments Platform (LVG2) → created, assignee **Mitch Davis** (the new project lead). End on the work item. |

## Setup before recording

0. **Install the development build first.** The demo site runs production now, and production must not run Ryan's handover there: it would also change another team's request (ITO-9618), and the reset script needs the development harness. BLOCKERS.md §3 has the steps (Remove the Done check, uninstall, install development, Watch, Add Done check, `mcp-enable`), and how to put production back afterwards. In beat 10, the MCP tool names then end in `_development`.
1. `python3 scripts/demo_reset.py`. Ryan owns everything again, and there is no open request for him.
2. If you film beat 10, check that `apps/tools/mcp-enable "Last Day"` ran after the install in step 0 (an install turns the MCP switch off). Sign the MCP client in once before filming.
3. In the browser:
   - collapse Jira's left sidebar (the button at the top left), so other apps' projects don't show;
   - crop the account avatar at the top right.
4. **Beat 1, the request:** raise it in the LVG portal as HR would, or off camera with `python3 scripts/golden_journey.py intake 2026-12-23`. Start the shot on the request.
5. **Beat 7, the dashboard Ryan made:** before beat 8, run `python3 scripts/golden_journey.py notice` off camera. The development build creates the dashboard as Ryan.
6. **Beat 8, the run.** Choose one:
   - **Run now (simplest, keeps the story's dates):** click **Run now** in the scheduled panel. The narration says "at five-thirty on his last day" over the run, so disclose it (below). The scheduled run itself is proven in `submission/proof/scheduler.md`.
   - **A real scheduled run:** use the recording day as the last working day, and set "When handovers run" on the admin page (Jira settings > Apps > Last Day) to about 10 minutes ahead in New York time. Film the panel when the 5-minute scheduler starts it. The screen then shows that day and time, so drop "Wednesday", "Thursday" and "five-thirty" from the narration ("At the end of his last day…").
7. **Beat 11:** after the run, create the work item in LVG2 (any summary, for example "Card capture retries fail after a timeout").
8. After filming:
   - delete the work item you created in LVG2;
   - set "When handovers run" back to 17:30 if you changed it;
   - run `python3 scripts/demo_reset.py`.

## Privacy and accuracy
- The panel says "you" to the viewer. The shared account's display name appears in the receipt, the closing note, Atlassian's user picker and the history line "Scheduled by …". Blur or crop it.
- Don't show the site's hostname (the address bar), other apps' projects (the sidebar), or the account avatar.
- Each claim in the narration matches what the product does. Only these are dramatised: the times of day, and that Ryan, Mitch, Cassi and Kevin are Atlassian demo personas.

## Disclosures (in the upload description and the film's AUDIT.md, never in the film)
- The voice is AI-generated (if it is), and so is the music (if it is).
- The demo personas are Atlassian's demo data. The project LVG2, its filters, dashboards and the LVG space are synthetic demo data created by our setup script (DATA.md §5).
- Ryan's "Q1 payments review" dashboard was created by a script acting as Ryan (Forge impersonation in the development build).
- If **Run now** was used, say so: "The handover was started with Run now instead of waiting until 5:30 pm; the scheduled run works the same way (proof in submission/proof/scheduler.md)."
- Waits were shortened in the edit: the scan takes about 6 s and the run about 15 s.
- The 22-of-56 figure was measured by us on Atlassian's public Jira on 21 Dec 2026 (research/GHOST-OWNERSHIP.md).

## Stranger test (fill in after the cut)
- Problem felt within about 10 s?
- One line to repeat ("The request already knows the deadline")?
- The example seen through to Done and the morning after?
- Is the date-move twist still a surprise at 1:35?
- Not yet listened to by a person:
