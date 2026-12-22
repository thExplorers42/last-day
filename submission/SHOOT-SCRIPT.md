# Shoot script: Last Day (about 2:50)

Record it top to bottom. **Say** is the voice-over, word for word. **Do** is exactly what to click. Every product shot is the
production app. Times are targets for the edit, not for the recording.

**The story in one line:** an engineering manager leaves, and nobody has to find out later what Ryan owned.
**Who:** Priya, the one Jira admin in IT (you play Priya). Ryan Lee leaves on Wednesday.
**The line to remember:** "Ryan's last day ended at 5:30. Nothing else did."

## Timing

| # | Time | Beat | Picture | Voice |
|---|---|---|---|---|
| 1 | 0:00–0:12 | It breaks | Prop A, phone chat | "Ryan left three weeks ago…" |
| 2 | 0:12–0:26 | The checklist | Prop B, spreadsheet | "We have a checklist…" |
| 3 | 0:26–0:40 | The guesswork | Props C and D, email and desk | "So we find out…" |
| 4 | 0:40–0:52 | The insight | The offboarding request | "But HR already filed…" |
| 5 | 0:52–1:14 | The plan | Handover map and table | "Fourteen things…" |
| 6 | 1:14–1:26 | Is it safe? | Rovo | "Anyone can ask…" |
| 7 | 1:26–1:40 | A person decides | Schedule dialog, refused close | "I check it…" |
| 8 | 1:40–1:52 | The twist | HR moves the date | "Then HR moves…" |
| 9 | 1:52–2:12 | The handover | The run | "End of the last day…" |
| 10 | 2:12–2:30 | Close it, ask again | Manual checks, Done, MCP | "Three things need hands…" |
| 11 | 2:30–2:40 | The morning after | New bug, already assigned | "Next morning…" |
| 12 | 2:40–2:50 | Close | Architecture, name card | "Ryan's last day…" |

If it runs long, cut shot 6 to the answer only, then trim shot 3. Never cut shots 8, 9 and 11.

---

## Part 1. The pain today (props, 40 s)

Small caption, lower left, on all three shots: **Re-enactment**. All names in the props are invented.

### Shot 1 · It breaks (0:00–0:12)
**Say:** "Ryan left three weeks ago. This morning, nobody can file a payments bug. And nobody knows what else Ryan owned."

**Make Prop A:** a group chat on a phone, named "payments-help" (Slack or WhatsApp, with test contacts):

| Who | Time | Message |
|---|---|---|
| Tomas | 9:02 AM | can't create a payments bug?? jira says "The default assignee does NOT have ASSIGNABLE permission" |
| Nadia | 9:04 AM | default assignee is still Ryan |
| Tomas | 9:04 AM | Ryan left on the 1st… |
| Nadia | 9:06 AM | so who owns this now? |
| Tomas | 9:11 AM | @Priya ?? |

**Film:** the phone's own screen recording. Let the messages arrive one at a time; hold 2 s on "so who owns this now?".

**Why it is fair:** the error is Jira's own wording
([Atlassian support](https://support.atlassian.com/jira/kb/user-is-not-able-to-create-jira-issue-in-a-project-even-with-the-required-permission-to-create-ticket/)). A real user: *"Our project manager has left the company and the
filter he created are not editable anymore."* ([Atlassian Community, 2021](https://community.atlassian.com/forums/discussion/1844504/access-filter-and-boards-from-deleted-user))

### Shot 2 · The checklist (0:12–0:26)
**Say:** "We have an offboarding checklist. Laptop, badge, email. Then one line that says: Jira stuff, ask Ryan. And Ryan's gone."

**Make Prop B:** a spreadsheet, `IT offboarding checklist v7 (Priya's copy).xlsx`, tab "Ryan L.":

| Task | Owner | Due | Done? | Notes |
|---|---|---|---|---|
| Collect laptop | Priya | 12/1 | yes | second laptop?? |
| Disable badge | Facilities | 12/1 | yes | |
| Forward email | Priya | 12/1 | yes | |
| Turn off account | Priya | 12/1 | yes | |
| Jira / Confluence stuff | **??** | 12/1 | | **ask Ryan what he owns** |
| Dashboards? filters? | ?? | | | do when someone complains |

Make "yes" cells green and the last two rows yellow.
**Film:** screen capture. The cursor runs down the green cells, then stops on "ask Ryan what he owns" for 3 s.

### Shot 3 · The guesswork (0:26–0:40)
**Say:** "So we find out one broken thing at a time. Something breaks, someone files a request, we fix that one."

**Make Prop C:** an email in a test mailbox, 6:00 AM, from "Automation alerts", subject **"Rule failed: Weekly payments
report (owner: Ryan L.)"**, body "This rule has failed 3 times. The rule owner has been notified." (It reached Priya only because
Ryan's mail is forwarded.) Last Day can't move automation flows itself; it lists them as a manual check, which shot 10 shows.
**Make Prop D:** three sticky notes on a monitor: "RYAN = refunds page??", "who has payments dashboard", "ask Mitch".
**Film:** the email as a screen capture (5 s), then a phone shot over your shoulder as you add the third note (5 s).
**On-screen quote, last 4 s:** *"something breaks, team raises a request, we fix that one."* r/jira, 2026
([source](https://www.reddit.com/r/jira/comments/1uio1u3/how_do_you_handle_jira_cleanup_when_someone/)).
Then show the title card, [film-cards/title-card.png](film-cards/title-card.png), for one second.

**Caption style, whole film:** text `#292A2E` on a white box with a 1 px `#DDDEE1` border and 6 px corners, in the same font as the cards (Helvetica
Neue in most editors). Colours and rules are in [THEME.md](THEME.md).

---

## Part 2. The golden journey (production, 1 min 50 s)

Nothing on screen may show the address bar, the account's picture or name, or Jira's left sidebar (see the checklist).

### Shot 4 · The insight (0:40–0:52)
**Do:** open the request (its key is printed by the prep command). Start at the top: summary **Ryan Lee**, then slowly scroll to
**Last working day**. Hold 2 s.
**Say:** "Let's rewind to before Ryan leaves. HR files the same request they always file. It has a name, and a date. So the
request already knows the deadline."

### Shot 5 · The plan (0:52–1:14)
**Do:** scroll to the **Ownership handover** panel. Hold 5 s on the map: *Ryan Lee, 14 things*, flowing to Cassi Owens (7), Kevin
Campbell (3), Mitch Davis (1) and Manual checks (3). Scroll to the table and read the **Why** column. **This is the bonus shot:** stop 3 s
on **Payments Platform (LVG2)**, Cassi: "Assigned 3 Payments Platform (LVG2) work items in the last 90 days (Teamwork Graph)". Then stop
on **Payments runbooks (LVG)**, Kevin: "In the Payments on-call team, linked to the Payments runbooks (LVG) space (Teamwork Graph)".
**Say:** "Last Day finds what Ryan owns that other people depend on. Fourteen things, in Jira and Confluence. Each one gets a new
owner, and a reason. Cassi already works on Payments, so Cassi leads it now. Kevin's on the on-call team, so the runbooks go to Kevin. Last Day reads
that from Atlassian's Teamwork Graph. It's not a guess."

### Shot 6 · Is it safe? (1:14–1:26)
**Do:** click **Ask Rovo** at the top of Jira, choose the agent **Last Day**, and type exactly:
> Is it safe to switch off Ryan Lee?

Wait for the answer (cut the wait). Hold 4 s on the "not yet" part of the answer. Close the chat.
**Say:** "Anyone in IT with Jira admin rights can just ask Rovo. Is it safe to switch Ryan off? Not yet. And here's what's still open."

The wording changes a little each time; the facts don't. The agent only reads. It changes nothing, so it has no confirmation step.
The confirmation is a person's, in the next shot.

### Shot 7 · A person decides (1:26–1:40)
**Do:** in the panel click **Schedule handover**. Hold 3 s on the dialog: the time in bold, each new owner with a count. Click
**Schedule**. The panel says **Scheduled · Runs Wed 23 Dec at 5:30 pm New York time**. Then open the status menu at the top of the
request and choose **Mark as done**. Jira refuses. Hold 2 s on the message.
**Say:** "I check it, and I confirm it. Nothing moves until a person does. And if someone tries to close the request early, Jira
says no."

### Shot 8 · The twist (1:40–1:52)
**Do:** in the request's details click **Last working day**, pick **Thursday 24 December** and save. Wait 15 s, reload, and hold 3 s on the
panel: **Runs Thu 24 Dec at 5:30 pm**.
**Say:** "Then HR moves Ryan's last day to Thursday. Nobody tells IT." *(pause one second)* "Nobody has to. The handover moved
too."

### Shot 9 · The handover (1:52–2:12)
**Do:** click **Hand over now**, then **Hand over** in the dialog. Keep recording while it runs. Hold 4 s on **Handed over** and the green
ticks on the map. Scroll the table: every row shows its new owner.
**Say:** "End of the last day. It checks everything one more time, hands it over, and then checks again from the new owner's side."
*(let the ticks land in silence)* "Eleven things. No gap."

### Shot 10 · Close it, ask again (2:12–2:30)
**Do:** open the **Manual checks** tab and tick all three (automation flows, two laptops). The panel says **Done · Everything has a new
owner. The request can be closed.** Choose **Mark as done** again; this time it works. Cut to a terminal with Claude Code, text at
20 pt or larger, and type exactly:
> Use last-day: is it safe to switch off Ryan Lee's account?

Hold 4 s on the tool call (`check-person`) and the answer: yes.
**Say:** "Three things need hands, so a person ticks those. Now the request closes. And before an AI agent switches off the
account, it can ask the same question, over MCP. This time: yes."

### Shot 11 · The morning after (2:30–2:40)
**Do:** click **Create**. Project **Payments Platform (LVG2)**, any bug type, summary `Card capture retries fail after a timeout`, component
**Card payments**, assignee left on **Automatic**. Create and open it. Hold 3 s on the assignee: **Cassi Owens**.
**Say:** "Next morning, a payments bug comes in. It goes straight to Cassi. Nobody asks who owns this now."

---

## Part 3. Close (10 s)

### Shot 12 (2:40–2:50)
**Do:** nothing to record. In the edit, show [film-cards/architecture-card.png](film-cards/architecture-card.png) for 5 s, then the end card
[film-cards/end-card.png](film-cards/end-card.png) for 5 s. Both are 1920×1080.
**Say:** (over the diagram) "Ryan's last day ended at five-thirty." *(pause)* "Nothing else did." (over the card) "Last Day."

---

## Prep checklist

**The demo site (15 minutes before)**
- [ ] `scripts/film_mode.sh on` (about 1 minute). It limits production to our own projects. **Never click Hand over now or let a schedule reach its
      time without it**: Ryan also approves another team's request (ITO-9618), and the run would change it.
- [ ] `scripts/film_mode.sh check` says `LD_DEMO_SCOPE` is set and "Starting state."
- [ ] `scripts/film_request.py 2026-12-23` raises Ryan's request and prints its key. The plan must say **14 things**. If it says 15, film
      mode is off: stop. If it says 13, Jira's search is still catching up: wait a minute and click **Check again**.
- [ ] Mitch, Kevin, Cassi, the Payments on-call team and the Payments pages and filters already exist. Nothing else to create.
- [ ] MCP switch: `../tools/mcp-enable "Last Day"` (already on; a reinstall turns it off).
- [ ] Claude Code: `claude mcp add --transport http last-day https://mcp.atlassian.com/forge/318cbe77-0726-4a08-bb1a-9c1f1d3f95e8`,
      then `/mcp` and sign in. Do this before recording: the sign-in shows an email address.
- [ ] Open the request once and close the tour if it appears.

**The screen**
- [ ] 1920×1080, browser zoom 110%, light theme, browser full screen with the address bar hidden or cropped.
- [ ] Do Not Disturb on, bookmarks hidden, Jira's left sidebar collapsed (it lists other teams' projects).
- [ ] The admin account's name shows in the receipt comment, the **Activity** tab, the owner picker and Jira's AI summary. Stay off them, or blur.
- [ ] Terminal: hide the user and machine name in the prompt.

**Props to make first:** A (chat), B (spreadsheet), C (email), D (three sticky notes). The title, architecture and end cards are ready in [film-cards/](film-cards/).

**When you finish (do not skip)**
- [ ] Delete the bug from shot 11.
- [ ] `scripts/film_mode.sh off`. It removes the limit, deletes Ryan's request and gives Ryan everything back. It must end with "Film mode
      is OFF." Judges' installs find almost nothing while the limit is on.

**To redo a take after the run:** `python3 scripts/prod_reset.py`, wait a minute, then `scripts/film_request.py 2026-12-23` again.

## Recording tips

- Screen: QuickTime (File > New Screen Recording) or OBS at 1920×1080, 30 fps. Props: a phone held sideways, near a window.
- Record the voice separately in a small, soft room, phone or mic a hand's width away. Peaks around −12 dB, never touching 0.
- Read slowly. Keep the pauses in shots 8, 9 and 12 silent.
- Move the mouse slowly and stop before you click. Record 2 s before and after each action.
- **Cut:** page loads, Rovo's wait (about 10 s), the 15 s wait and reload in shot 8, the MCP wait. **Speed up:** the run in shot 9, only if it passes
  15 s. **Keep in real time:** the Schedule click, the refused close, the ticks landing.

## YouTube

**Title:** `Last Day · their last day ended at 5:30, nothing else did`

**Description:**
```
When someone leaves, the project leads, filters, dashboards, pages and approvals they own stay behind, and teams find out one broken thing at a time. Last Day reads the offboarding request HR already files, shows everything the person owns on a handover map, and picks a new owner for each thing, with a reason. A Jira admin confirms once. At 5:30 pm on the actual last working day, it hands everything over and checks each change from the new owner's side. If HR moves the date, the handover moves too. The request can't close until nothing is left. A Rovo agent and MCP tools answer "is it safe to switch this person off?"

Built on Atlassian Forge for Codegeist 2026. Eligible for Runs on Atlassian.

Code and install guide: https://github.com/thexplorers42/last-day

About this video: the opening scenes (chat, spreadsheet, email, sticky notes) are re-enactments with invented names. The app is the real production build on a shared Codegeist demo site, limited to our own demo projects while filming. The people are Atlassian's demo personas, and the Payments project, its filters, dashboards and pages are sample data we made. The handover was started with "Hand over now" instead of waiting until 5:30 pm; the scheduled run does the same thing. Waiting time is cut or sped up.

Quote: r/jira, 2026: https://www.reddit.com/r/jira/comments/1uio1u3/how_do_you_handle_jira_cleanup_when_someone/
```
Add if true: `The voice is AI-generated (<tool>).` and `Music: <track> by <artist>, <licence>.` Tick YouTube's "altered or synthetic content" box
only if you use an AI voice. Upload as **Unlisted**, not Private.
