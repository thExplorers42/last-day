# Decisions

Each entry: the decision, then why. Newest last.

1. **2026-12-20 — Host demo leaver requests in our own JSM project `LVG` created from Atlassian's HR template (`simplified-hr-service-desk`).**
   Why: the shared site's HR project belongs to the demo data and other apps; the HR template ships a standard "Offboard an employee" request type (407) with a last-working-day field, so the app keys off a real, standard template instead of a custom form. The project lead is our account and the default assignee is Unassigned.

2. **2026-12-20 — Automation rules are listed as an admin check, not detected.**
   Why: the Automation REST API states Forge and OAuth2 apps cannot access it. Guessing rule actors from issue history would be unreliable, and faking detection would mislead judges and users. The product says so plainly and links the admin to the rule list.

3. **2026-12-20 — Working product name "Last Day".**
   Why: it names the core idea (the handover runs on the leaver's last day) and is unused among the ~1,390 existing entries; "Handover"/"Loose Ends"-style names are taken. In-product labels stay plain ("Ownership handover").

4. **2026-12-21 — Never modify objects we did not create on the shared demo site.** Scans of demo personas (e.g. Alana Grant) are read-only; one-click fixes are demonstrated only on objects in LVG that we create and label as synthetic demo data.
   Why: seven apps share the site, and SHARED-BRIEF forbids changing others' objects.

5. **2026-12-21 — The shared Atlassian account is never used as a demo leaver.**
   Why: all seven apps use the same account, so it owns other apps' projects and filters; a handover run on it would touch other teams' work.

6. **2026-12-21 — Compete on timing and people, not on inventory size.**
   Finding: `research/COMPETITION.md` shows inventory-and-transfer is crowded. *Loose Ends* already covers filters, dashboards, boards, both leads, roles, approvals, pages, space admins, Assets references, successor ranking, dry run, undo, Rovo, MCP, Teamwork Graph and a Jira validator. At least 18 Marketplace apps transfer ownership, and one (TeamBit Steward) runs admin-scheduled handovers.
   Decision: Last Day's job is to make the **last day run itself from the HR request**:
   - prepare at intake;
   - ask the manager only about weak-evidence items;
   - give the leaver the few things only they can do;
   - run at the end of the last working day in the leaver's time zone, following date changes and re-checking first;
   - verify each change from the new owner's side;
   - block closure until done;
   - open a request automatically when someone leaves unannounced.
   We cover fewer object types than Loose Ends, but each one end to end and verified.
   Why: the user brief asks to innovate in the approach ("who does the work, and when"). The evidence (`USER.md`) shows the real failure is timing: "something breaks, team raises a request, we fix that one".

7. **2026-12-21 — Object types in scope:**
   - default assignee via project lead and via component lead;
   - filters, with their boards and subscriptions;
   - shared dashboards;
   - the only project admin;
   - Confluence pages they own;
   - the only space admin;
   - pending JSM approvals;
   - Assets: the person's record and their hardware to return.
   Shown as checks rather than fixed: automation rules (Forge can't list them; we link to Atlassian's Transfer user screen), API tokens and scripts, app connections. Out of scope:
   - Atlassian Home goals and projects: the Teamwork Graph query `atlassianUserGoalsAndProjects` returned 0 rows or "Permission checks are temporarily unavailable" for every persona on the demo site;
   - open work items: we link to Jira's bulk change, as reassigning work is a team decision, not an ownership fix;
   - knowledge-transfer interviews: other entries do this.
   Why: each kept type is evidenced as breaking (`USER.md`) and was checked as fixable by the app (`research/API-FINDINGS.md`, spike section).

8. **2026-12-21 — Demo leaver: Ryan Lee (demo persona); manager Mitch Davis (from Assets); teammate Cassi Owens.**
   Why: Ryan owns nothing on the shared site except 20 open work items, so a site-wide scan finds only the demo objects we create. Assets has his People record (PPL-273, manager Mitch Davis) and two laptops. Demo objects "owned" by Ryan are created by the setup script **as Ryan via Forge offline impersonation** (development only), named with a `[Last Day demo]` prefix, and kept inside LVG/LVG2 and our own Confluence space.

9. **2026-12-21 — The development harness web trigger is stripped from production builds.**
   Why: `forge eligibility` says a web trigger makes the app ineligible for Runs on Atlassian. The production deploy script removes the harness module, and the write-impersonation flags used only for seeding demo data.

10. **2026-12-21 — Things without stronger evidence go to the leaver's manager by default; there is no separate manager decision step.** This replaces "the manager confirms weak-evidence items" in 6. Each row shows why that person was picked, and anyone working the request can change it before the handover runs.
    Why: it removes a step instead of adding one. Practitioners "confirm a recipient with the affected team" (`research/VOICES.md` §D), and the manager stands for the team; a new owner can still pass a single item on later with Atlassian's own "change owner". A blocking "manager must decide" step would stall handovers whenever a manager is slow, and the demo personas' e-mail addresses are hidden, so we could not verify that notifying them reaches no real person. The template's own JSM approval step stays as it is.

11. **2026-12-21 — The leaver is never asked to do anything.** This replaces "give the leaver the few things only they can do" in 6.
    Why: offboarding requests include terminations, where alerting the person is wrong. What only the leaver could do turned out to be small: filter e-mail subscriptions have no API, so the new owner re-subscribes (shown on the filter's row), and automation rules go to the admin's Transfer user screen.

12. **2026-12-21 — Handover changes run as the app, not by impersonating the approving admin.**
    Why: the spike showed every change in scope works as the app (dashboards with `extendAdminPermissions: true`). Safety comes from four checks instead: only Jira admins can schedule or run a handover (checked server-side); the approver's admin permission is checked again when the run starts; the leaver is re-scanned first; and every change is read back and verified. Offline impersonation stays only where the platform needs a user: Teamwork Graph reads in background jobs (as the admin who turned Last Day on) and seeding demo data in development.

13. **2026-12-21 — Demo objects keep natural names; the synthetic label sits on their containers and in DATA.md.** This replaces the `[Last Day demo]` name prefix in 8.
    Why: prefixes on every filter and page make the product screens look fake in the film and to judges. The LVG2 project, its components and the LVG space say in their descriptions that they hold synthetic demo data, and DATA.md lists everything the setup script creates.

14. **2026-12-21 — Last Day acts only on request types an admin turns on, on its admin page. Nothing is on by default.**
    Why: an app should not start acting on HR requests the moment it is installed. On the shared site it must stay inside LVG. The admin page lists the offboarding request types it found (for example the HR template's "Offboard an employee" and the demo data's "Employee offboarding") so turning one on is one click.

15. **2026-12-21 — Development-only guard: the run refuses anything outside LVG, LVG2 and the LVG space when `LD_DEMO_SCOPE` is set.**
    Why: on the shared site Ryan Lee has project-admin permission in 11 projects through the demo data. A bug in the "only admin" logic must never change another team's project. The variable is set only in the development environment; production has no such limit.

16. **2026-12-21 — Verification uses the products' own permission checks, not impersonation of the new owner.**
    Why: Jira's bulk permission check (`POST /rest/api/3/permissions/check`) and Confluence's content permission check answer "can Mitch administer this project / edit this page" for another user, and an owner read-back covers filters and dashboards (an owner can always edit them). There is no need to act as a person who approved nothing.

17. **2026-12-21 — Non-admin viewers of the request see a summary, not the item list.**
    Why: HR agents can see the offboarding request but not necessarily the leaver's filters, dashboards or pages, whose titles can be sensitive. Jira admins (who could see all of it anyway) get the full plan; everyone else sees the state, the date and the counts.

18. **2026-12-21 — Jira projects are called "projects", even where the site now says "space".**
    Why: the demo site is halfway through Atlassian's rename (LVG2's settings say "Space lead" next to "Default Assignee: Project Lead"). One handover plan lists both Jira projects and Confluence spaces, so in Last Day "space" always means a Confluence space.

19. **2026-12-21 — Automation is one row, "Automation flows", with a link to Global automation.**
    Why: Jira's automation screen now calls rules "flows" (tabs Flows / Audit log / Templates). The API cannot list one person's rules reliably (see 2), and Jira's own ••• → Transfer User moves all of them at once, so the row tells the admin to use it and links there.

20. **2026-12-21 — Once a handover is approved, the owners shown are the owners used.**
    Found in the UI pass: a confirm dialog said Cassi Owens takes over a space, but the run gave it to Kevin Campbell, because the last check before the run found a page the first check had missed (Confluence search lags) and re-ranked the owners. Now a re-check keeps every owner in a scheduled, running or already-run plan. If one of those people can no longer take something, it waits for a person to choose. New things found at the last check still get owners by the same rules (they follow the kept owner of their project or space) and are marked new in the receipt. Before anyone approves, a re-check may still suggest a better owner, and the history says which owners changed. Unit tests cover all three cases.

21. **2026-12-21 — Things created during the notice period join the plan at the last check, by the same rules.**
    Why: the run re-scans the leaver first. A dashboard made the day before leaving is exactly the kind of thing that gets missed. Leaving it out would recreate the problem; asking someone to approve it at the moment of leaving would stall the run. It is marked "new" and listed in the receipt.

22. **2026-12-21 — A change that failed is tried again on the next run, never silently dropped.**
    Why: a failed change may have half worked (a role added but the read-back stale). Each step re-reads the thing first, so the retry either verifies it, finishes it, or finds it already belongs to someone else.

23. **2026-12-21 — The last tick posts a short closing note on the request.**
    Why: the receipt is written when the run ends, while some checks for a person are still open ("Not ticked yet"). When the last one is ticked, an internal note says who ticked each and that the request can be closed, so the request never ends on an out-of-date receipt.

24. **2026-12-21 — "Only admin" means the only person named in the project's Administrators role, with no group named.**
    Why: if a group holds the role, someone in it can still administer the project after the leaver goes. Last Day does not guess group membership; it reports only the cases where nobody else is named.

25. **2026-12-21 — Lists stop at fixed limits and say so ("100 or more").**
    Why: some people own a lot (Alana Grant leads 62 components on the demo site). A Forge function has a time limit, and a plan of hundreds of rows is not readable anyway. The limits are in `scan.js` (`LIMITS`).

26. **2026-12-21 — A Confluence page owner change adds a page version, with a message that names Last Day.**
    Why: the public API changes the owner through a page update (CONFCLOUD-79857). The version message ("Owner changed from Ryan Lee to Kevin Campbell (Last Day handover)") makes the change visible in the page history.

27. **2026-12-21 — Demo requests are raised on behalf of demo personas.**
    Why: the shared admin account must not appear as the person raising requests, and Jira's approval step must not be approved by its own requester. The setup and journey scripts use JSM's `raiseOnBehalfOf`.

28. **2026-12-21 — `list-handovers` takes a plain filter: "upcoming", "needs attention", "done", "canceled", a person's name or a request key.**
    Why: people ask an agent for "upcoming" or "stuck" handovers, or about one person. One free-text input is easier for an agent to fill than several typed fields, and an empty one lists all recent handovers.

29. **2026-12-21 — Reinstalling the app turns its MCP switch off.**
    Seen in the fresh-install test: after uninstall and install, the MCP endpoint refused the tools until a site admin enabled "Expose tools to MCP-compatible apps" again. JUDGE-INSTALL.md lists that step. Uninstalling also leaves the Done check in the workflow. A reinstall of the same environment shows it as on; a different environment cannot run it, and Jira then refuses those transitions (decision 35).

30. **2026-12-21 — The agent's data says who ticked each check for a person; the person leaving never does them.**
    Found in the real Rovo chat: with only "Automation flows: ticked", the agent wrote "Completed by Ryan Lee". The actions now return `checksForAPerson` lines such as "Return LAP-08-APP-8889 (laptop): ticked in the panel by NAME", and the agent's instructions say these checks are done by a Jira admin or IT. The next chat got it right ([proof](submission/proof/rovo-chat.md)).

31. **2026-12-21 — The panel shows only on requests Last Day tracks, and the admin pins it open with Jira's own "Show for all work items".**
    Why: the panel's display condition is the request's `lastday.handover` property, so it never appears on other projects' work items (checked on another team's work item). Jira collapses app panels by default, and its ••• → "Show for all work items" is the native way to keep one open. The admin page says so instead of the app forcing it.

32. **2026-12-21 — The panel says "you" to the person viewing it ("scheduled by you", "Ticked by you").**
    Why: it reads naturally, and it keeps the viewer's own name off the screen. Receipts and notes on the request use names, because everyone working the request reads them.

33. **2026-12-21 — A run with nothing to hand over says "nothing needed a new owner", not "0 things handed over".**
    Why: a leaver who owns nothing others depend on is good news, and the receipt should read that way. A unit test covers the wording.

34. **2026-12-21 — The Done check passes every work item Last Day does not track.**
    Why: a request type often shares its workflow with other request types, and the check must never block someone else's work. The expression returns true when the work item has no `lastday.handover` property. Proof on production: LVG-16, raised before its type was watched, moved to Done with the check on, while Mitch Davis's tracked request LVG-17 was refused ([proof](submission/proof/production-judge-path.md)).

35. **2026-12-21 — The admin page finds a Done check left by another install ("Broken") and offers Repair and Remove. Stopping watching removes it.**
    Why: after the demo site switched from the development build to production, every "Mark as done" in LVG failed with "couldn't find validator 'handover-done-check'", even on untracked requests, because the workflow still named the uninstalled environment's check. The page compares the check in the workflow with this install's own rule id. The text tells admins to remove the check before uninstalling.

36. **2026-12-21 — Production replaced the development build on the demo site, and the judge path was walked there by hand, stopping before any run.**
    Why: judges meet production. Production has no `LD_DEMO_SCOPE`, and on the shared site Ryan Lee is also an approver on another team's request (ITO-9618), so a run would change something we did not create. Screens 5–7 (after a run) therefore stay from the development build, and the captions say so. Filming a run needs the development build installed again (BLOCKERS.md).

37. **2026-12-21 — Confluence page search follows the cursor in `_links.next` and drops duplicates.**
    Why: found only on production, where Mitch Davis's 377 pages were in scope. Confluence's search ignores `start` and returns the first page again, so each of his first 50 pages was listed twice and the rest were never seen. Checked against the live API: `start=50` returned the same 50 ids, the cursor returned 50 new ones.

38. **2026-12-21 — A list that stopped at its limit keeps the request open after a run, and Run now takes the next ones.**
    Why: lists stop at 100 pages, filters or dashboards per run so large sites stay fast. Without this, the run would hand over 100 of Mitch's 377 pages, then the Done check would pass while 277 were still his. The panel says so before the run ("Mitch owns more than 100 pages…"); after it, the plan needs attention until a run finds no more. The site-wide project list's limit is not something a second run fixes, so it never blocks. A unit test covers both.

39. **2026-12-21 — A handed-over row hides its reason ("Mitch is the project lead people go to").**
    Why: after the change, the present tense is wrong. The row shows the result and how it was verified instead.

40. **2026-12-21 — The Rovo starter asks about Mitch Davis, and the code is MIT-licensed.**
    Why: Mitch is on every Atlassian demo site and owns enough to make the answer interesting there; Ryan Lee's interesting things are our own demo objects. MIT matches the skill's licence, so others can reuse the skill and the code.

41. **2026-12-21 — The film keeps the date-change twist in the middle; the written pitch says it first.**
    Why: the final review asked for the *when* in the first 45 seconds. The film says and shows it at 0:30–0:42 (the panel's "runs Wed 23 Dec at 5:30 pm New York time"), but HR moving the date stays a twist at 1:35, because told at the start it would not surprise. The README's first line and the Devpost pitch, which judges read without the film, say both at once.

42. **2026-12-21 — No evidence-strength floor for space-admin picks yet, and the linked-team path is still unit-tested only.**
    Why: both were nice-to-have items in the final review. A floor would change who takes over the LVG space in the film's plan after its screens and proof were taken; every row already shows its evidence, and the admin approves each owner before anything runs. Showing linked teams live needs an Atlassian team linked to LVG2 and the LVG space, which was left for after the deadline. DONE.md lists both.

43. **2026-12-21 — For the end-to-end usage guide, production was checked on the demo site with the development build's limit set for about 40 minutes.** Every persona but three is an approver on ITO-9618, another team's request, so a production run here would have changed it. We set `LD_DEMO_SCOPE` (LVG, LVG2, LVG space) on production at 16:13:52 and deployed 2.7.0, then checked on LVG-20 and LVG-21: the request, the plan, every panel button, the Change and Schedule dialogs, the Done check before and after scheduling, a moved last day, an unknown person, and the MCP tools. The user then asked us to finish by 17:05 UTC, so the run itself was not repeated on production (it was checked on the development build). We deleted LVG-20 and LVG-21, confirmed the starting state with the new read-only `scripts/prod_reset.py --check`, removed the variable and deployed 2.8.0 at about 16:56 (no production variables left; eligible for Runs on Atlassian). USAGE-E2E.md marks each step production or development build.

44. **2026-12-21 — The screens and the demo site read like a real product; provenance lives in the docs only.** This replaces the container labels in 13. Project, component and space descriptions in LVG and LVG2 now describe the team's work, and DATA.md says which objects are synthetic.

45. **2026-12-21 — The handover map is a Frame, not a chart.** No UI Kit chart shows one person's things flowing to several people. The Frame draws only what the panel sends it, calls no API and needs no new permission, and the table under it holds the same facts. Without the Frame, the panel shows the totals as a list.

46. **2026-12-21 — The first-run tour is an inline card, not a modal, and counts as seen when it first opens.** A modal would cover the request someone came to read. Counting it on first view means nobody is shown it twice; "Take the tour" replays it.

47. **2026-12-21 — "Remove the Done check before uninstalling Last Day" stays on the admin page.** It is the one line of advice left there, because skipping it leaves a workflow that refuses "Mark as done".

48. **2026-12-21 — The user films on production, in a short "film mode".** `scripts/film_mode.sh on` sets `LD_DEMO_SCOPE` (LVG, LVG2, LVG space) on production and deploys; `off` removes it, deploys and resets the demo data. Why: the film should show the build judges install, and without the limit a run here would change another team's request (ITO-9618). This replaces filming on the development build. The limit reaches every production install, so it is on only while filming. The "Q1 payments review" beat was dropped: creating something as Ryan needs the development harness.

49. **2026-12-21 — Every picture uses the app's own tokens (submission/THEME.md), and one script applies them.** `submission/theme/render.py` themes the Mermaid blocks and renders the diagrams, gallery, thumbnails and film cards, so they can't drift apart. The navy thumbnail went, because the app has no dark background. The Done check picture now shows only Jira's message, because the rest of that screen was the old panel.

50. **2026-12-22 — The polish pass removes more than it adds.** Gone: the admin page's three count boxes, the map's detail line, the Assets ID and the action column when nothing can change. "Run now" became "Hand over now" everywhere, so the button, its dialog and the docs use one verb. The table has a **Why** column, which becomes **Result** after a run.

51. **2026-12-22 — A project's new lead comes from the Teamwork Graph before the manager.** The people who resolved the most work there are checked against the work items the graph links to them; at least 3 in 90 days is needed. Why: the manager was a default, not evidence. Changing only a page's owner or title no longer counts as editing it, because our own handover does that.

52. **2026-12-22 — The demo site has a linked team, "Payments on-call".** `scripts/demo_team.py` creates it and links it to LVG2 and the LVG space (approved by the coordinator; this replaces the second half of 42). Its members are Ryan, Kevin and Max; the admin account that created it is not in it. No other team was touched.

53. **2026-12-22 — An unnamed page contributor is not a failed graph read.** The graph returns the list with one empty entry and an error beside it. The log counts the entry instead of calling the read failed, and a "temporarily unavailable" answer is retried once.

54. **2026-12-22 — Last Day reads the Teamwork Graph and does not write to it.** We looked at `graph:connector`. Its terms say you must not store "human resources information system data", and a handover record says who is leaving and when. It is meant for data from tools outside Atlassian, and everything Last Day knows is already in Jira and Confluence. It would also need `write:object:jira`, an extra setup step for each admin, and a reinstall. The prize covers reading, so the effort went into making the graph's decision the first thing the film shows.

55. **2026-12-22 — The film shows the graph choosing the new owners before 1:00.** The opening was cut from 40 s to 28 s (the failed-automation email went) to make room.

56. **2026-12-22 — The form enters one bonus: Teamwork Graph.** The MCP tools and the Rovo agent get short "Also relevant" notes. The thumbnails are now the relay-runner drawings, and the gallery uses only 22 Dec production screens.

57. **2026-12-22 — The pitch is "Quit at 5:30 and nothing breaks tomorrow."** The user locked it. It is also the README tagline, the YouTube title and first line, and the film's closing line.

58. **2026-12-22 — The panel says how many open work items the leaver still has, and links to them.** The number sits outside the plan's count, and Last Day does not reassign them. It is counted as the person looking at the panel: counted as the app, it included one restricted item that person can't open, so it did not match the search. Telling new owners and finding past leavers are left for later.
