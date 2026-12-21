# USER: who Last Day is for

Evidence: `research/VOICES.md` (56 verbatim quotes from 49 sources and 25 public Atlassian issues), `research/GHOST-OWNERSHIP.md` (our own measurement) and `research/COMPETITION.md` (what already exists). The quotes below are copied word for word, with their sources.

## The moment

HR files an **"Offboard an employee"** request in Jira Service Management. It names the person and their last working day:

> "Our HR department creates a ticket, and they use a custom field to specify the date and time that the offboarding should take place." ([JSM user, 2023](https://community.atlassian.com/forums/discussion/2398812/how-to-force-an-sla-date-time))

IT works through the identity and equipment steps. Nobody owns the question **"what does this person own that other people depend on?"** On the last day the account is switched off. The breakage shows up days or weeks later as new tickets:

> "then filter/dashboard cleanup is a separate ongoing thing - something breaks, team raises a request, we fix that one." ([r/jira, 2026](https://www.reddit.com/r/jira/comments/1uio1u3/how_do_you_handle_jira_cleanup_when_someone/))

> "As admins, we respond to service requests to fix dashboard or filter permissions as needed." ([enterprise admin, r/jira, 2026](https://www.reddit.com/r/jira/comments/1uio1u3/how_do_you_handle_jira_cleanup_when_someone/))

The advice practitioners give each other is about timing, which is exactly what the tools don't help with:

> "If possible, transfer ownership before deactivating the account. If they leave suddenly, disable access first, then audit and transfer right after." ([r/jira, 2026](https://www.reddit.com/r/jira/comments/1uio1u3/how_do_you_handle_jira_cleanup_when_someone/))

## The people

| Person | Their part today | What they want |
|---|---|---|
| **Jira/Atlassian admin in IT** (primary user; job ads call it IT systems administrator or service desk/IT support) | Gets the HR request. If they think of it at all, they check filters, dashboards, leads and space admins one admin screen at a time. More often they fix breakage after the switch-off, one complaint at a time. Some things they cannot fix at all after the fact (filter subscriptions, below). | Not to be the person who discovers, weeks later, that issue creation in a project has been failing. Not to spend the leaver's last day clicking through admin screens. |
| **The leaver's manager** | Knows who should take over the team's board, runbooks and approvals, but is rarely a Jira admin and is never asked. | Their team keeps working on day one after the departure. One short decision, not a project. |
| **HR coordinator** (the requester) | Files the request with the last working day and then has no view of the IT side. | To see that the leaver's handover is done before the date, and to change the date without re-briefing IT. |
| **The leaver**, during their notice period | The only person who knows what their filters, subscriptions and scripts are for. Some things only they can still do while their account works. | A short, clear list of what only they can do before they go. |
| **The team** (the people who depend on the leaver's things) | Find out after the switch-off: a board whose filter nobody can edit, issue creation failing, an approval stuck. | Nothing to notice at all. |

## What actually breaks (documented behaviour)

Ranked by how quickly people feel it. Details and sources are in `research/VOICES.md` §A.

1. **Issue creation fails** when the project's or component's default assignee is the departed lead: *"We couldn't create the work item. The default assignee does NOT have ASSIGNABLE permission OR Unassigned work items are turned off."* ([Atlassian KB](https://support.atlassian.com/jira/kb/user-is-not-able-to-create-jira-issue-in-a-project-even-with-the-required-permission-to-create-ticket/))
2. **Boards and shared filters lose their editor.** *"Our project manager has left the company and the filter he created are not editable anymore."* ([Community, 2021](https://community.atlassian.com/forums/discussion/1844504/access-filter-and-boards-from-deleted-user)) A board on a private filter can lock everyone out ([Atlassian KB](https://support.atlassian.com/jira/kb/troubleshooting-you-cant-access-this-board-you-dont-have-permission-to-access-this-board-based-on-its-filter-to-access-this-board-update-the-filters-owner-and-permissions/)). Removing a user can move filters and dashboards to the trash: *"Please fix this, we just lost half a days productivity because of this!"* ([JRACLOUD-84210](https://jira.atlassian.com/browse/JRACLOUD-84210), 72 votes)
3. **Scheduled filter e-mails stop, and admins can't take them over.** *"I am a Jira system admin, but I cannot see how to edit or delete filter subscriptions that were set up by a former employee."* ([Community, 2023](https://community.atlassian.com/forums/discussion/2258772/editing-or-deleting-a-filter-subscription-owned-by-someone-else); request [JRACLOUD-97525](https://jira.atlassian.com/browse/JRACLOUD-97525)). **Only the leaver can act on these, and only before they go.**
4. **Approvals wait on someone who has gone.** Deactivated approvers stay on the approval list ([JSDCLOUD-13020](https://jira.atlassian.com/browse/JSDCLOUD-13020)).
5. **Spaces and projects lose their only admin.** *"Space Admin is no longer with company. How may we regain page access?"* ([Community, 2026](https://community.atlassian.com/forums/discussion/3221741/space-admin-is-no-longer-with-company-how-may-we-regain-page-access)) Recovery needs a site admin.
6. **Automation rules tied to a person.** *"We don't want our flows tied to specific user accounts, especially if someone leaves the org."* ([AUTO-2008](https://jira.atlassian.com/browse/AUTO-2008), 218 votes) Atlassian now has a native bulk **Transfer user** screen for automation. Forge apps cannot list automation rules, so the honest job is to send the admin to that screen at the right moment and record that it was done.
7. **Pages owned by people who have left.** *"How do I list all pages owned by deactivated users, so that I can reassign ownership (or archive)?"* ([Community, 2024](https://community.atlassian.com/forums/discussion/2692460/list-all-pages-owned-by-deactivated-users))

How common is it? On **Atlassian's own public Jira, 22 of 56 projects** (including Jira Cloud and Confluence Cloud) still name a deactivated account as project lead. On **MongoDB's public Jira, 472 open work items** sit with deactivated accounts, three quarters of them untouched for over a year. These are public trackers, not company sites; see `research/GHOST-OWNERSHIP.md`.

## What already exists, and what is missing

Finding and transferring what a person owns is well covered. Native screens transfer one filter, dashboard or page at a time. Automation has a bulk **Transfer user**. At least 18 Marketplace apps and a dozen Codegeist entries offer inventories with transfers. The most complete is *Loose Ends*, which also gates the Jira transition.

What nobody does well (`research/COMPETITION.md` §4) is the **timing and the people**:
- **Preparing at intake.** Others open an unscanned case, or need an admin to start a scan.
- **Following the HR date.** No entry runs the handover on the actual last day, follows a postponed or cancelled date, or re-checks for things created during the notice period.
- **Asking the right person.** Admins are asked to choose successors they can't judge, while the manager who could is not asked.
- **Proving it worked.** Few check that the new owner can actually edit the filter or administer the space.
- **Covering things only the leaver can do,** like subscriptions, while they still can.

## The shift Last Day makes (who does the work, and when)

Updated on 21 Dec after the build. Three rows changed from the first plan: who decides, the leaver's part, and unannounced departures (DECISIONS 10 and 11, README "Limits").

| | Today | With Last Day |
|---|---|---|
| **When the work starts** | After something breaks | When HR files the request |
| **Who finds what they own** | The admin, by hand, if at all | The app, in seconds, from the request |
| **Who decides who takes over** | The admin, guessing | The app suggests from evidence (Teamwork Graph co-editors and linked teams, recent work, other admins), with the manager as the default. Each row says why, and the admin who approves can change any of them. |
| **Who does the things only the leaver can do** | Nobody, then it's too late | Nobody has to: the leaver is never asked, because some departures are terminations. The new owner subscribes to a filter's e-mails again (said on the filter's row), and an admin moves automation flows with Jira's Transfer User and ticks it. |
| **When the handover happens** | Whenever someone gets to it | At the end of the last working day in the leaver's time zone. It follows the HR date and re-checks first. |
| **How we know it worked** | Someone complains later | Each change is checked from the new owner's side, and the request can't close until nothing is left |
| **Unannounced departures** | Found when something breaks | Not built yet. Testing it would mean deactivating real accounts on the shared demo site. |

The admin's part shrinks to the exceptions the platform doesn't allow an app to do. Today that means automation rules: Last Day links straight to Atlassian's Transfer user screen and records who confirmed it.

## Golden moment (for the demo)

On the morning of Ryan's last day, HR moves his last working day back by a day. Nobody tells IT. Last Day moves the handover with it. That evening it re-checks Ryan's things and finds the dashboard he made yesterday. It hands everything to the people the plan named and the admin approved, checks each change from the new owner's side, and posts a receipt on the request. The request closes. The next morning his team's board, filters and runbooks just work.
