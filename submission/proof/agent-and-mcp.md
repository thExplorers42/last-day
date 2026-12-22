# Proof: the Rovo agent and the MCP tools on production (22 Dec 2026)

Production was limited to our own demo projects while we checked it. The people are Atlassian's demo personas.

## Rovo agent, production 2.18.0, request LVG-29, before the run

Asked in Rovo chat, with the agent **Last Day**: *"Is it safe to switch off Ryan Lee?"*

> Not yet: Ryan Lee's handover for offboarding request LVG-29 has not run yet. It is scheduled for Wednesday, December 23 at 5:30 pm New York time. There are 11 items still belonging to Ryan that are planned for handover […]

It then listed the 11 things under Cassi Owens (7), Kevin Campbell (3) and Mitch Davis (1), and the checks left for a person: automation flows and two laptops. Screenshot: [../screens/09-rovo-ryan.png](../screens/09-rovo-ryan.png).

## MCP, production 2.17.0, request LVG-28, before the run

A client signed in with OAuth called `check-person {"person":"Ryan Lee"}` at `https://mcp.atlassian.com/forge/318cbe77-0726-4a08-bb1a-9c1f1d3f95e8`. Shortened:

```json
{
 "answer": "From the offboarding request Last Day is tracking.",
 "request": "LVG-28", "person": "Ryan Lee", "status": "Ready to schedule",
 "lastWorkingDay": "Wed 23 Dec", "safeToDeactivate": false,
 "planned": [
  {"newOwner": "Cassi Owens", "things": ["Project lead: Payments Platform (LVG2) (Assigned 3 Payments Platform (LVG2) work items in the last 90 days (Teamwork Graph))", "…6 more"]},
  {"newOwner": "Kevin Campbell", "things": ["Only space admin: Payments runbooks (LVG) (In the Payments on-call team, linked to the Payments runbooks (LVG) space (Teamwork Graph))", "…2 more"]},
  {"newOwner": "Mitch Davis", "things": ["Waiting for their approval: LVG-3 Promotion: Cassi Owens (Ryan's manager (on the request))"]}
 ],
 "counts": {"total": 14, "handedOver": 0, "open": 14}
}
```

## MCP after a finished handover, production 2.12.0, request LVG-24

After the run and the three ticks (21 Dec, 23:56 UTC), the same call answered with status **Done**, `safeToDeactivate: true` and "Nothing is open."
