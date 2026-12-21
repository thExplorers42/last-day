---
name: offboarding-readiness
description: Check whether it is safe to deactivate a person's Atlassian account, and explain what they still own that other people depend on (project and component leads, shared filters and dashboards, Confluence pages and spaces, pending approvals). Use when someone asks if a leaver can be switched off, what would break if someone left, or how an offboarding handover is going.
allowed-tools: check-person list-handovers get-handover
license: MIT
metadata:
  app: last-day
---

# Is it safe to switch this person off?

Last Day finds what a person owns that others depend on, plans a new owner for each thing from evidence, and hands
everything over at the end of their last working day. These tools only read: nothing changes from here.

## Steps

1. If the question names a person, call `check-person` with their full name (or account id).
   - If they have an offboarding request, the answer comes from its plan: status, when the handover runs, what is
     handed over and to whom, and what is still open.
   - If they do not, the answer is a read-only check across the site of what they own today.
2. If the question names a request key (for example `LVG-12`), call `get-handover`.
3. If the question is about what is coming up this week, call `list-handovers`.

## How to answer

- First line: "Yes" only when `safeToDeactivate` is true. Otherwise "Not yet", with the number of things still open.
- Then the things, grouped by new owner (from `handedOver` and `planned`) or by type (from `owns`), each with why it
  matters.
- Always end with what a person must still do: automation flows (apps cannot see them; Jira admin settings > System >
  Global automation, filter Owned by the person, then ••• > Transfer User) and hardware to return (from Assets).
- Never invent owners, dates or counts. Never claim something was changed: these tools cannot change anything.
