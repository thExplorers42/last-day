# Idea brief: When someone leaves, find what breaks
- **Folder:** apps/leaver-ghosts
- **Assigned Jira project keys:** LVG (plus LVG2 if needed). Do not touch the existing HR or ITS projects on the site.
- **Likely category:** Business Teams (IT and HR), or Software Teams. Decide.

## The pain
When an employee leaves, two things go wrong:
1. **Access lingers.** A vendor survey found nearly 8 in 10 ex-employees keep some access, and Ivanti's survey found 26% of deprovisions take over a week.
2. **Things they owned silently break when their account is switched off:**
   - automation rules that run as them
   - filters and dashboards other people depend on
   - project or component lead and default-assignee roles
   - Confluence pages only they own
   - scheduled jobs and integrations tied to their tokens

Thumbtack handles over 1,000 joiner/mover/leaver requests a year in JSM.

Evidence: /Users/saurabh/Documents/a/code.noindex/hackathons/codegeist/codegeist-context/research/round3/c-business-teams/SUMMARY.md and voices.csv. Find more real voices: r/sysadmin and r/jira threads on what broke after a user was deactivated, e.g. "automation actor deactivated", "filter owner left the company". Check jira.atlassian.com suggestions about this; /Users/saurabh/Documents/a/code.noindex/hackathons/codegeist/codegeist-context/research/round3/a-jac-demand/ may help.

## Pitch line (video only)
"When Sam leaves, Sam's account is switched off, and the weekly invoice automation that ran as Sam silently dies. We find everything that will break, before it does."

## Starting direction
**Reimagined:** detected, not declared. The scan happens before switch-off, and the fixes are one click each.
1. **A leaver request** (JSM) for a person and a date triggers a scan of what that person owns or runs across Jira and Confluence. Verify exactly what the Forge and REST APIs can see: filters, dashboards, project leads, components, automation rules, Confluence page ownership, etc.
2. **Each item is listed with its impact** (who depends on it), and the app suggests a new owner, e.g. the manager or a teammate via Teamwork Graph if genuinely useful.
3. **Rehoming is one confirmed click** for each item, or all at once.
4. **The ticket can't close** until the list is empty, plus equipment returned (Assets) if natural.
5. **A Rovo agent and MCP tools.** For example, "What would break if Priya left?"

## Real data
Mostly the real demo site itself: real Jira and Confluence objects. Create realistic ownership in your own LVG project and spaces; don't modify others' objects. Any synthetic users or objects must be labelled.

## Award fit
- **Category:** to be decided.
- **Bonus:** Best Agents, MCP, or Teamwork Graph (people and ownership relationships are a natural graph use; verify what the Teamwork Graph API actually exposes).

## Watch out
- Check what Forge can actually read. Automation-rule ownership may not be exposed: verify, and don't fake it.
- Respect permissions. A scan should only show what the requester may see.
- An existing entry ("Loose Ends") pitches a similar "what breaks when someone leaves" idea. Judges won't compare, but make ours clearly better: real detection, one-click fixes and a calm UI.
