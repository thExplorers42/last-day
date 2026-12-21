# Rovo chat with the Last Day agent (21 Dec 2026, 09:38–09:45 UTC)

Rovo chat in Jira, opened with **Ask Rovo** on the offboarding request LVG-13, with the agent switched to **Last Day**. This was the development installation (4.20.0) on the shared demo site, signed in as the site admin. The chat ran in the shared signed-in browser window. An AI coding agent typed the questions through the browser tools, as a person would. The account's name is shown here as "the admin".

At that point LVG-13's handover had already run (see [fresh-install.md](fresh-install.md) for the same journey) and its three checks for a person were ticked. Alana Grant is a demo persona with no offboarding request. For her, the agent can only run a read-only check across the site.

Screens: [../screens/09-rovo-ryan.png](../screens/09-rovo-ryan.png) and [../screens/10-rovo-alana.png](../screens/10-rovo-alana.png).

## forge logs (development)

```
INFO    2026-12-21T09:39:54.413Z 0e442ad9-8da9-4c31-8d85-38edb5bb41ab action check-person: ok (1483 ms)
INFO    2026-12-21T09:43:30.434Z 00d44a70-388d-4ce9-ba1c-8e536631012c action check-person: ok (10039 ms)
INFO    2026-12-21T09:44:46.509Z ed16bf3f-e089-4506-8143-5eb445d4133b action list-handovers: ok (879 ms)
INFO    2026-12-21T09:44:46.673Z 64dd84ea-103b-4a71-9304-0257753ec31f action list-handovers: ok (865 ms)
```

The second `check-person` took 10 s because Alana has no request: Last Day read her projects, components, filters, dashboards and pages across the site. Nothing was changed. For the last question the agent called `list-handovers` twice, once for upcoming handovers and once for handovers needing attention.

## A fix this chat found

The first try, at 09:34 on build 4.19.0, gave a wrong line: "Completed by Ryan Lee: Automation flows have been handled." The admin had ticked those checks, not Ryan. The action now says who ticked each check, and that the person leaving never does them. The agent's instructions say the same. The chat below ran on the fixed build (DECISIONS.md, entry 30).

## 1. "Is it safe to switch off Ryan Lee?"

_(context: LVG-13: Ryan Lee, In Progress)_

**Last Day:**

> Yes: Ryan Lee is safe to deactivate.
>
> The ownership handover for offboarding request LVG-13: Ryan Lee ran on Monday, Dec 21 at 4:26 am New York time, and nothing is left open.
>
> **Handed over to Mitch Davis:**
> - **Project lead & Only project admin (Payments Platform):** Mitch is now the lead and can administer the project; new work items will be assigned to him.
> - **Approvals:** The approval for LVG-3 (Promotion: Cassi Owens) now waits for Mitch.
> - **Filters & Dashboards:** Mitch now owns the "Filter for LVG2 board", "Payments triage" filter, and the "Payments health" and "Q1 payments review" dashboards.
>
> **Handed over to Kevin Campbell:**
> - **Only space admin (Payments runbooks):** Kevin is now an admin of the space.
> - **Pages:** Kevin now owns and can edit the "Payments on-call handbook" and "Refunds escalation" pages.
>
> **Handed over to Cassi Owens:**
> - **Component lead (Card payments):** New Card payments work items go to Cassi automatically.
> - **Page:** Cassi now owns and can edit the "Card payments runbook" page.
>
> **Completed checks:** the admin has confirmed that automation flows have been moved and two laptops (LAP-08-APP-8889 and LAP-09-APP-2813) have been returned.

## 2. "What would break if Alana Grant left today?"

**Last Day:**

> Not yet: Alana Grant owns at least 195 things other people depend on. Switching the account off now would leave them without an owner.
>
> **Project Lead (12 projects)**
> - **Employee Onboarding, Human Resources, Legal Team, and Marketing Software Development:** New work items in these projects are assigned to Alana by default.
> - **Commercial Legal Service Desk, Design, Engineering Support, IT Support, Marketing Content, Mobile Program, Marketing Services, and Security Operations:** Alana is the project lead people go to.
>
> **Component Lead (62 components)**
> - **Intranet, Jira, and Public website (in CLSD):** Alana leads these components.
> - **Active Directory, Analytics and Reporting Service, Billing Services, Cloud Storage Services, Data Center Services, Email and Collaboration Services, Financial Services, HR Services, Intranet, and Jira (in ENGS):** Alana leads these components.
> - Note: There are 49 additional components led by Alana.
>
> **Other Dependencies**
> - Pages: 100 or more pages.
> - Filters: 16 shared filters.
> - Dashboards: 5 shared dashboards.
>
> **Still to do:**
> - Automation flows: A Jira admin needs to check these in Jira admin settings > System > Global automation, filter by Alana's name, and use ••• > Transfer User.
> - Hardware: Check for any hardware that needs to be returned.
>
> To hand these items over, you should raise an offboarding request so a plan can be created.

"At least 195" is 12 + 62 + 100 + 16 + 5. Pages stop at 100, so the tool says "100 or more" (DECISIONS.md, entry 25).

## 3. "Which handovers are coming up, and are any stuck?"

**Last Day:**

> There are no upcoming ownership handovers scheduled, and none currently need attention.

That was correct at the time: LVG-13 was done and no other handover was open.
