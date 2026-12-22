# Last Day: the simple script (about 2 minutes 15)

This replaces the voice-over in [SHOOT-SCRIPT.md](SHOOT-SCRIPT.md). Prep, reset, recording tips and the YouTube text are still there.

| Say | Show and do |
|---|---|
| "Hey, I'm [name]. Imagine I look after Jira at a company that handles card payments for shops." | You on camera |
| "Last month, Sam left. The next morning, nobody could report a bug. Jira was still trying to give every new one to Sam." | The phone chat (prop 1) |
| "Now Ryan is leaving on Wednesday. Our checklist covers the laptop and the badge. For Jira, it just says: ask Ryan." | The spreadsheet (prop 2). Stop the cursor on `ask Ryan what he owns` |
| "That's why we built Last Day. It lives inside Jira, on the leaving request HR already sends us." | Title card, one second. Then Ryan's request; scroll slowly past **Last working day** |
| "It finds everything Ryan owns that other people depend on, and picks a new owner for each thing." | The **Ownership handover** panel. Hold on the map |
| "How does it pick? It asks Atlassian's Teamwork Graph, which knows who works on what. Cassi already works on Payments, so Cassi takes over the project. Kevin's team is linked to these help pages, so Kevin gets those." | Scroll to the table and zoom in on **Why**. Hold on **Payments Platform (LVG2)**, then on **Payments runbooks (LVG)** |
| "I can also ask our Rovo agent: is it safe to switch off Ryan's account? Not yet. And it tells me what's left." | **Ask Rovo** → agent **Last Day** → type `Is it safe to switch off Ryan Lee?` → hold on the answer → close the chat |
| "I check the plan, and I schedule it. Nothing changes hands until I say so." | **Schedule handover** → hold on the dialog → **Schedule** |
| "If someone tries to close the request too early, Jira says no." | Status menu at the top → **Mark as done** → hold on **Transition failed** |
| "Then HR moves Ryan's last day to Thursday, and forgets to tell me. That's fine. The handover moved too." | Click **Last working day** → **24 December** → save. Wait 15 seconds, reload, hold on **Runs Thu 24 Dec at 5:30 pm** |
| "It runs by itself at the end of the last day. I'll start it now, so you can see it." | **Hand over now** → **Hand over**. Keep recording |
| "Everything goes to its new owner, and Last Day checks that each change really worked." | Hold on **Handed over** and the green ticks, then scroll the table |
| "A few things need a person, like collecting the laptops. I tick those off, and now the request can close." | **Manual checks** tab → tick all three → status menu → **Mark as done** |
| "Before my AI assistant switches the account off, it can ask too, through Atlassian's MCP server. This time, the answer is yes." | Claude Code: type `Use last-day: is it safe to switch off Ryan Lee's account?` Hold on the answer |
| "And the next morning, someone reports a payments bug. It goes straight to Cassi." | **Create** → space **Payments Platform (LVG2)** → type **Bug** → summary `Card capture retries fail after a timeout` → component **Card payments** → leave **Assignee** on **Automatic** → **Create**. Open it and hold on **Assignee: Cassi Owens** |
| "Last Day. Quit at 5:30 and nothing breaks tomorrow." | End card |

If it runs long, cut the "close too early" row first. Keep the Teamwork Graph row, and get to it before 1:00.

## The two props

**1. Phone chat**, a group called "payments-help" (test contacts):

| Who | Message |
|---|---|
| Tomas | can't create a payments bug?? jira says "The default assignee does NOT have ASSIGNABLE permission" |
| Nadia | it still goes to Sam |
| Tomas | Sam left yesterday… |
| Nadia | so who owns this now? |

**2. Spreadsheet**, called "Leaving checklist: Ryan":

| Task | Due | Done? | Notes |
|---|---|---|---|
| Collect laptop | Wed | | |
| Return badge | Wed | | |
| Forward email | Wed | | |
| Jira and Confluence stuff | Wed | ?? | ask Ryan what he owns |

Put a small **Re-enactment** caption on both.
