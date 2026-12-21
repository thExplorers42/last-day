# Proof: Last Day's MCP tools, called by a real MCP client

**When:** 2026-12-21, 07:18–07:19 UTC, on the demo site, development environment (app version 4.x).
**Client:** the MCP TypeScript SDK (`@modelcontextprotocol/sdk`, Streamable HTTP + OAuth), connected to
`https://mcp.atlassian.com/forge/318cbe77-0726-4a08-bb1a-9c1f1d3f95e8` as a Jira admin, after an admin
switched on "Expose tools to MCP-compatible apps" for Last Day.

## tools/list

```json
[
  {
    "name": "check-person_development",
    "input": [
      "person"
    ]
  },
  {
    "name": "list-handovers_development",
    "input": [
      "filter"
    ]
  },
  {
    "name": "get-handover_development",
    "input": [
      "request"
    ]
  }
]
```

## tools/call, and the matching `forge logs` lines

```
INFO    2026-12-21T07:18:50.063Z dad41d07-a418-4802-a187-f8234a696398 action check-person: ok (1482 ms)
INFO    2026-12-21T07:19:01.502Z 93cd10f9-8aa6-4411-8909-26f27ba10b62 action check-person: ok (9312 ms)
INFO    2026-12-21T07:19:05.131Z 56343e04-376f-4de8-9391-85e283456870 action list-handovers: ok (1380 ms)
INFO    2026-12-21T07:19:09.815Z be5fa6a0-4e3f-4d88-b81c-35182a39dcfd action get-handover: ok (1400 ms)
```

### 1. `check-person_development` {"person": "Ryan Lee"} (has an offboarding request)

```json
{
  "answer": "From the offboarding request Last Day is tracking.",
  "request": "LVG-7",
  "person": "Ryan Lee",
  "status": "Handed over",
  "lastWorkingDay": "Fri 18 Dec",
  "lastRun": "Mon 21 Dec at 2:15 am New York time",
  "safeToDeactivate": false,
  "stillOpen": "Still to tick: automation rules, return of LAP-08-APP-8889 (laptop) and return of LAP-09-APP-2813 (laptop).",
  "counts": {
    "total": 14,
    "handedOver": 11,
    "open": 3
  }
}
```

### 2. `check-person_development` {"person": "Alana Grant"} (no request: a read-only check across the whole site, 9.3 s)

```json
{
  "answer": "Not yet: Alana Grant owns at least 195 things other people depend on. Switching the account off now would leave them without an owner.",
  "person": "Alana Grant",
  "safeToDeactivate": false,
  "owns": {
    "Project lead": 12,
    "Component lead": 62,
    "Filter": 16,
    "Dashboard": 5,
    "Page": "100 or more"
  },
  "notChecked": "Automation rules (apps cannot see them).",
  "note": "Read-only check: nothing was changed. To hand these over, raise an offboarding request; Last Day plans it there.",
  "privateItemsLeftAsIs": {
    "filters": 1,
    "dashboards": 0,
    "personalPages": 0
  }
}
```

### 3. `list-handovers_development` {}

```json
{
  "scheduledCount": 0,
  "handovers": [
    {
      "request": "LVG-7",
      "person": "Ryan Lee",
      "status": "Handed over",
      "lastWorkingDay": "Fri 18 Dec",
      "open": 3,
      "total": 14
    }
  ]
}
```

### 4. `get-handover_development` {"request": "LVG-7"}

```json
{
  "request": "LVG-7",
  "person": "Ryan Lee",
  "status": "Handed over",
  "lastWorkingDay": "Fri 18 Dec",
  "lastRun": "Mon 21 Dec at 2:15 am New York time",
  "safeToDeactivate": false,
  "stillOpen": "Still to tick: automation rules, return of LAP-08-APP-8889 (laptop) and return of LAP-09-APP-2813 (laptop).",
  "counts": {
    "total": 14,
    "handedOver": 11,
    "open": 3
  }
}
```

The full answers name every thing handed over, its new owner and the check that verified it
(for example "Project lead: Payments Platform (LVG2). Verified: Mitch Davis is the project lead and can be
assigned new LVG2 work.").
