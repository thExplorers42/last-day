# Proof: the Teamwork Graph picks new owners (21 Dec 2026, 09:59 UTC)

When a request comes in, Last Day reads the Teamwork Graph (Forge `graph` API) to find people who already work on what the leaver owns:

| Query | Used for |
|---|---|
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

**Correction (production 2.6.0, 11:54 UTC).** The log line above counted every owner chosen from page-editing evidence, including the space admin, whose reason is worked out from the page evidence rather than read from the graph. From 2.6.0 it counts only owners the graph itself supported, and it logs graph errors. The same plan on production logged *"6 Teamwork Graph reads (3 with errors), 2 new owners from its evidence"*: the two pages above. The errors are a GraphQL null in the graph's contributor lists, and those pages fall back to page history ([production-judge-path.md](production-judge-path.md), section 6).

On the demo site no Atlassian team is linked to LVG2 or the LVG space, so this plan has no linked-team candidates. The unit tests cover that path (`app/test/plan.test.mjs`).
