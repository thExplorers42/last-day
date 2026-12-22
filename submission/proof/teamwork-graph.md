# Proof: the Teamwork Graph picks new owners

## Production 2.17.0, request LVG-28 (22 Dec 2026, 00:13 UTC)

```
INFO 2026-12-22T00:13:56.360Z scan 67157: ready, 14 items, 10 Teamwork Graph reads (all answered), 5 contributors the graph could not name, 4 new owners from its evidence, 7739 ms
```

The four owners the graph chose, as `check-person` returned them over MCP on production:

```
project lead  Payments Platform (LVG2)   → Cassi Owens      Assigned 3 Payments Platform (LVG2) work items in the last 90 days (Teamwork Graph)
page          Card payments runbook      → Cassi Owens      Edited this page 2 times (Teamwork Graph contributor)
space admin   Payments runbooks (LVG)    → Kevin Campbell   In the Payments on-call team, linked to the Payments runbooks (LVG) space (Teamwork Graph)
page          Refunds escalation         → Kevin Campbell   Edited this page 2 times (Teamwork Graph contributor)
```

Five more things follow those picks: the project's only admin role, two shared filters and the Payments health dashboard go to Cassi, and the on-call handbook goes to Kevin. Of the last two things, one is decided by Jira activity (the Card payments component, to Cassi) and one goes to Ryan's manager (an approval).

**The linked team is demo data.** `scripts/demo_team.py` creates the Atlassian team "Payments on-call" (Ryan Lee, Kevin Campbell, Max Taylor) and links it to the project and the space. The app then finds it with `atlassianTeamsBySpace`, like any other team.

**About the errors in earlier logs.** Before 2.17.0, 3 reads per plan were logged "with errors". In a page's contributor list the graph can return an entry with no person in it, and GraphQL reports that as an error next to an otherwise complete answer. Last Day already used the people it did name. It now counts those entries separately, retries a read once when the graph says it is temporarily unavailable, and calls a read failed only when it is. We can't tell from the answer who the unnamed entries are.

## The first version, on the development build (21 Dec 2026, 09:59 UTC)

When a request comes in, Last Day reads the Teamwork Graph (Forge `graph` API) to find people who already work on what the leaver owns:

| Query | Used for |
|---|---|
| `atlassianUserAssignedJiraWorkItems` | Who works in each project the leaver leads: Jira names the five people who resolved the most work there, and the graph says which work items each one is assigned (its first 25). Last Day counts those in the project updated in the last 90 days. At least 3 work items, most first. Added in production 2.15.0. |
| `confluencePageContributors` | Who else edited each page the leaver owns. A co-editor is strong evidence for the page, and the person who edited most of the leaver's pages in a space is strong evidence for that space's admin role. |
| `atlassianTeamsBySpace` and `atlassianTeamMembers` | Members of the teams linked to the project or space, as candidates. |
| `atlassianUserInTeams` | The leaver's own teams, shown on the plan. |

These reads run in the background job as the admin who turned Last Day on (DECISIONS.md, entry 12). If the graph is not available, the plan says so and falls back to the other evidence.

## forge logs (development 4.22.0, request LVG-15 raised after `scripts/demo_reset.py`)

```
INFO    2026-12-21T09:59:23.778Z 9e96b4c2-b9d9-45f4-9e37-0a440699507c request LVG-15: watched (Offboard an employee); planning
INFO    2026-12-21T09:59:32.434Z 009bd629-3b7c-4209-b7bc-2f6deded2d78 scan 66934: ready, 14 items, 6 Teamwork Graph reads, 3 new owners from its evidence, 6037 ms
```

## The three owners chosen from that evidence

```
space-admin   Payments runbooks (LVG)     → Kevin Campbell   Edited 1 of Ryan's 3 pages in this space
page          Card payments runbook       → Cassi Owens      Edited this page 2 times (Teamwork Graph contributor)
page          Refunds escalation          → Kevin Campbell   Edited this page 2 times (Teamwork Graph contributor)
```

A fourth page, "Payments on-call handbook", has no other editor, so it follows the space: "Takes over the Payments runbooks (LVG) space". The panel shows each reason as "Why Kevin: …" ([../screens/02-why.png](../screens/02-why.png)).

**Correction (production 2.6.0, 11:54 UTC).** The log line above counted every owner chosen from page-editing evidence, including the space admin, whose reason is worked out from the page evidence rather than read from the graph. From 2.6.0 it counts only owners the graph itself supported, and it logs graph errors. The same plan on production logged *"6 Teamwork Graph reads (3 with errors), 2 new owners from its evidence"*: the two pages above. The errors are a GraphQL null in the graph's contributor lists: one contributor can't be resolved, and the others still come back ([production-judge-path.md](production-judge-path.md), section 6).

That day no Atlassian team was linked to LVG2 or the LVG space, so this plan has no linked-team candidates. The unit tests cover that path (`app/test/plan.test.mjs`).
