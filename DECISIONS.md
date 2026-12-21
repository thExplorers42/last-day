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
