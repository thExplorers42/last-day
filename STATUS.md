# STATUS: leaver-ghosts ("Last Day")

**Phase:** 5 (build) starting. Phases 1–4 are done: USER.md, DATA.md, JUDGING-PLAN.md, SPEC.md.
**Blockers:** none.
**Account:** Claude-yog since 2026-12-21 ~05:50 UTC.

## What works (verified on the demo site)
- **Spike complete** (`research/API-FINDINGS.md`, both spike tables). Every handover in scope works as the app:
  - filters, dashboards (with `extendAdminPermissions: true`), project and component leads, project roles;
  - Confluence page owners and space admin roles;
  - replacing a pending approver.
- **Reads that work as the app:** boards by filter, bulk permission check for another user, CQL `owner = "<id>"`, Assets AQL, and Teamwork Graph teams, members and page contributors.
- **Done check.** The app added its own validator to LVG's "Mark as done" transition through the workflows API. It blocks with a dynamic message and allows Done when nothing is open (tested on LVG-2).
- **Spike objects deleted.** LVG2 and the LVG Confluence space are back to the demo base.

## Product direction
- Set in DECISIONS 6–17.
- Golden journey, screens and scope: SPEC.md.
- Category and bonus prizes (Business Teams; Teamwork Graph, Agents, MCP): JUDGING-PLAN.md.

## Next (phase 5, in order)
1. Engine (pure, with tests): evidence ranking, plan build and merge, schedule time in the leaver's zone, messages, receipt.
2. Scanner and executors with the live APIs.
3. Intake trigger, queue consumer, KVS, issue property.
4. Panel and admin page (UI Kit).
5. Scheduler, date changes, cancel.
6. Rovo, skill, MCP.
7. Demo setup and reset, golden-journey script.

## Demo site state (all ours)
- **LVG:** JSM HR template, request type 407, workflow "LVG: Employee offboarding". The Done check is on "Mark as done" (161). No requests yet: LVG-1 and LVG-2 were deleted.
- **LVG2:** lead Ryan; components "Card payments" (Ryan) and "Refunds" (Cassi); Administrators = Ryan; board 213 on filter 10237 (ours).
- **Confluence space LVG:** id 4358147, homepage 4358390.
- **App "Last Day":** development 4.0.0, installed in Jira and Confluence. The harness key and URL are in `.secrets/`.

## Requirement from the user (06:10 UTC)
- Mermaid user-flow diagram at the top of the README. The SPEC.md diagram is the draft.
- Architecture diagram in "How it works".
- Render-check both, and export PNGs for Devpost.

_Last updated: 2026-12-21 ~06:35 UTC_
