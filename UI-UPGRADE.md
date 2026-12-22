# UI upgrade

Written on 21 December 2026, before the code. The goal: an admin understands each screen in one glance, and Last Day looks like any established Atlassian app.

## What UI Kit offers, and what fits here

| Component | Use in Last Day | Why |
|---|---|---|
| **Frame** | The handover map in the panel | No UI Kit component draws one person's things flowing to several new owners. Only one Frame is allowed per module, and `jira:issuePanel` supports it. It needs no new scope or egress if its CSS and JavaScript are separate files. |
| **ProgressTracker** | Five steps: Plan, Schedule, Hand over, Manual checks, Close | The guidelines suggest 3 to 6 short steps. It answers "where are we?" without a sentence. |
| **Tabs** | Panel: Handover, Manual checks, Activity. Admin page: Handovers, Settings | Replaces a scroll of about four screens. |
| **DynamicTable** | Things and new owners, 10 per page | Leavers can own more than 100 pages, and it sorts and pages without extra code. |
| **User** | New owners in tables and dialogs | Avatar, name and profile card, as everywhere else in Jira. |
| **ProgressBar** | The view for people who aren't Jira admins | They get counts, not the list, so one bar says it. |
| **EmptyState** | No handovers yet, nothing for a person to check | Says what will appear and offers the next action. |
| **Lozenge** | Status only | The guidelines keep lozenges for status and tags for descriptions. |
| Donut, bar and line charts | Not used | A site has a handful of handovers at a time. Three counts are clearer than a donut with two slices. |

## Screens

### Panel on the request, for Jira admins

- **One glance:** what this person owns, who gets it, whether it is scheduled, and what to do next.
- **Before:** a sentence for the state, a paragraph of counts, a line of evidence, then a card per new owner with four lines per thing.
- **After, top to bottom:**
  1. Status lozenge and one short line ("Runs Wed 23 Dec at 5:30 pm New York time"), with **Take the tour** on the right.
  2. The progress tracker.
  3. The **handover map**: the leaver on the left, and a ribbon to each new owner, sized by the number of things. "Needs a new owner" is amber and "Manual checks" is grey. A ribbon turns green once its things are handed over and verified. Clicking an owner filters the table below.
  4. One primary button. If something has no new owner, the button is **Choose new owner** instead of a disabled Schedule button.
  5. Tabs. *Handover*: a table of things, new owner with the reason, and Change. *Manual checks*: checkboxes. *Activity*: who the person and manager are, how they were found, and the history.
- **Without the Frame:** if the map doesn't load within a few seconds, the same totals appear as a plain list.

### Panel, for everyone else

- **One glance:** how far along the handover is.
- **Before:** the same paragraph of counts and a permissions sentence.
- **After:** status, tracker, a progress bar with "4 of 14 handed over", and one quiet line saying Jira admins manage it. The data shown to non-admins doesn't change, so there is no map.

### Schedule and Run now dialogs

- **One glance:** when it runs and who gets how much.
- **Before:** a paragraph per new owner listing every thing, then a three-sentence note.
- **After:** the time in bold, one row per new owner with a count, and one line about the check and the receipt.

### Change owner dialog

- **One glance:** who has it now and the best alternatives.
- **After:** the current owner and the alternatives as people with a reason, then the picker. The title is the thing's name.

### Who is leaving?

- **After:** the same choices, shown as people with a **Select** button, above the picker.

### Admin page

- **One glance:** what is scheduled, what needs an admin, what is finished.
- **Before:** an intro paragraph, a table with a six-line explanation, a run-time card, recent handovers at the bottom, and an information box.
- **After:** *Handovers* tab with three counts and a table with the run time. *Settings* tab with request types and the run time. A site that isn't watching anything opens on Settings. One quiet line remains, because skipping it breaks a workflow: "Remove the Done check before uninstalling Last Day."
- **Removed:** the intro, the Done check essay, the "Showing the panel" box and the "Demo scope" banner. The explanations move to the tour and the README.

## First-run tour

- An inline card beside the part it explains, with that part outlined, step dots, **Back**, **Next** and **Skip**. A modal would cover the request someone came to read, and it could not point at anything.
- Panel, admins: progress, map, action, details. Panel, others: progress, amount done, who manages it. Admin page: handovers, watched requests, Done check, run time.
- It opens once per person for the panel and once for the admin page. Forge storage keeps this under the person's account id. It counts as seen when it first appears, so nobody is shown it twice; **Take the tour** replays it.

## What stays the same

Scopes, egress, the data each role can see, and every action. All numbers come from the stored plan.

## Result

Live in production 2.10.0 on 21 December 2026 at about 23:03 UTC. Pictures: [submission/ui-upgrade](submission/ui-upgrade) (`before-*`, `after-*`).

**Checked on production** (LVG-22 and LVG-23, both deleted afterwards): the tour opens on the first visit and stays closed on the next one, for the panel and the admin page; Take the tour; the map; all tabs; the owner and schedule dialogs; scheduling; the "needs a new owner" state; the admin page.

**Not checked on production:** clicking a ribbon's owner to filter the list, dark mode, the view for people who aren't Jira admins, and the screens during and after a run. Unit tests cover the filter and step logic, and every state was rendered once with stand-in components.

**Polish pass, 22 December (production 2.12.0 to 2.21.0).** Every screen was checked again on production, now including the run, the finished state and selecting a name on the map. Changed since the design above: the admin page has no counts, the table has a **Why** column that becomes **Result**, "Run now" is **Hand over now**, all rows show when there are 15 or fewer, and rows keep their place during the run. The `after-*` pictures are from this pass. Still not checked: dark mode, and the view for people who aren't Jira admins.
