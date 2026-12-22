# Install and try Last Day (about 10 minutes)

**You need:**
- an Atlassian Cloud site with Jira Service Management, where you are a site admin (to install) and a Jira admin (to use Last Day);
- optionally Confluence and Assets, which make the plan richer.

The Codegeist demo sites have all three.

**Installation link (production build, eligible for Runs on Atlassian):** [Install Last Day (production)](https://developer.atlassian.com/console/install/318cbe77-0726-4a08-bb1a-9c1f1d3f95e8?signature=AYABeEfLZDOw%2FoiY2YXVGYEq4isAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBLGVfiKe%2BFPl5pYgD2An%2BnQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDAdp%2BNc0tlDPRHKV3QIBEIA76PBCNdaUFfTfahwcaifK4%2BY7ZtNBcjQvYxZfKvPHvRZuH%2FW799mv6lH5exzrjER37yDuOnZIa6adPHoAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgHTLf5IPpngHz64%2BCDsVVBiAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMe%2BArTHs4nXp7pW4AAgEQgDu94RUbD9MD%2FWm3rht%2Fq969eDa24rhp2MsatQ7%2F5Bh5zZ44pSWE%2F7JxmbTVaCfjcys4K1%2Fo3%2BZlIZWySgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAfxySNZQB7e0ouTspIQWZJ8AAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAy%2FaesQO6qAMyMx39ACARCAOyTRKCKJ5g858NwSd%2BuK60rxcYq0u%2BdQwqAfiXgDGe4FT8foFZkYhq3tyWFplEYULsrosc7yiieVG2XjAgAAAAAMAAAQAAAAAAAAAAAAAAAAABKm%2FlZl4ugtRenD4mshixP%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADLMsNjWEv6LPXad%2BdPfSKDhTte3YgiT8BEb%2BtvSUCMyhymQWDEl70XSo6SEqu8zKsCK1Ej4cw16s8lmLODPuIrNC6U%3D&product=jira&product=confluence)

Nothing on your site changes until you click **Schedule handover** or **Hand over now** on a request. Everything before that, and every agent question, only reads.

## 1. Install (2 minutes)
1. Open the installation link and choose your site.
2. Review the permissions and install. Last Day reads, and on your instruction changes:
   - project and component leads, and project roles;
   - filter and dashboard owners;
   - Confluence page owners and space roles;
   - the Approvers field.

   It reads Assets and the Teamwork Graph. It calls nothing outside Atlassian.
3. **Confluence is optional.** If the install screen offers it, keep it selected. If you installed into Jira only, open the link again and add Confluence. Without it, Last Day cannot hand over pages or space admin roles.

## 2. Turn it on (1 minute)
1. In Jira, go to **Settings (gear) > Apps**. In the left menu under **Apps**, choose **Last Day**.
2. A short tour opens the first time. On the **Settings** tab, under **Offboarding requests**, turn on **Watch** for your offboarding request type. Examples:
   - "Offboard an employee" in a service project made from Atlassian's HR template;
   - "Employee offboarding" in the demo data's Human Resources space.

   If you have none, create a service project (Jira now calls it a space) from the **HR service management** template. It includes "Offboard an employee".
3. Click **Add Done check**. The column then says **On**. "Mark as done" is now refused while anything the person owned still has no new owner. It only applies to requests Last Day tracks: other work items in the same workflow close as usual.
4. Before you uninstall Last Day, click **Remove** in that column. Jira keeps an app's check in the workflow after the app is gone, and then refuses those transitions.

The time a handover runs is on the same page: 17:30 in the person's own time zone, by default.

## 3. Raise a request and read the plan (3 minutes)
1. Raise the offboarding request for a person on your site, with a last working day a few days ahead. Put the person's full name in the summary (or in the request's employee field), and their manager in "Employee's manager".
   - **On Atlassian's demo data, try Mitch Davis, with Alana Grant as the manager** (as in Assets). Mitch leads 4 projects and a component, owns 6 shared filters and 377 Confluence pages, and 4 requests wait for his approval. Every one of them gets a new owner, so the plan is ready to schedule. Last Day lists his first 100 pages and says so; each run takes the next ones.
   - Alana Grant owns hundreds of things. Last Day stops counting at 100 of each kind and says so.
2. Open the request. Under its title, click the **Ownership handover** button (Last Day's icon). In the panel's **•••** menu, choose **Show for all work items**, so it opens by itself next time.
3. Within seconds the panel shows:
   - a first line that says whether the handover is ready, and when it would run;
   - a map of what the person owns and who takes it over; click a new owner to filter the list below;
   - the **Handover** tab: each thing with its new owner and the reason (for example "Also an admin of …", "Edited this page 2 times (Teamwork Graph contributor)", "Mitch's manager (in Assets)");
   - the **Manual checks** tab: automation flows and any laptops in Assets. Apps can't change these, so a person ticks them.

   **Change** next to any row picks someone else.
4. Try **Mark as done** on the request. Jira refuses with Last Day's message, which names what is still open.

## 4. Hand over (optional: this changes owners on your site)
1. Click **Schedule handover**. The dialog shows the time and how much goes to each new owner, for example "Fri 9 Jan at 5:30 pm New York time". It runs then by itself. If the last working day has already passed, it runs within 5 minutes.
   - Change the request's last working day: the schedule follows, and the panel says why.
   - Cancel the request: the schedule is dropped.
2. Or click **Hand over now**, for a sudden departure. Last Day checks the person again first, so anything new is included. Then it hands each thing over, verifies it from the new owner's side, and posts a receipt on the request as an internal note.
3. Tick the checks on the **Manual checks** tab. Last Day posts a short closing note, and **Mark as done** now works.

## 5. Ask the agent (Rovo)
Open **Ask Rovo > Agents > Last Day** and try:
- "What would break if Alana Grant left today?" A read-only check across the site.
- "Is it safe to deactivate Mitch Davis?" It answers from the request, if one exists, or from a read-only check.
- "Which handovers are coming up?"

The agent answers Jira admins only.

## 6. Use the MCP tools (outside agents)
1. **Enable them once:** admin.atlassian.com > Apps > Sites > (your site) > Connected apps > **Last Day** > View app details > **Expose tools to MCP-compatible apps** > Enable.
2. **Connect an MCP client** to `https://mcp.atlassian.com/forge/318cbe77-0726-4a08-bb1a-9c1f1d3f95e8`. Sign in with your Atlassian account and allow access. For example, in Claude Code:
   ```bash
   claude mcp add --transport http last-day https://mcp.atlassian.com/forge/318cbe77-0726-4a08-bb1a-9c1f1d3f95e8
   ```
   Then ask: "Using last-day, is it safe to deactivate Mitch Davis?"
3. The tools are:
   - `check-person` (input `person`: a name or account id);
   - `list-handovers` (optional `filter`: "upcoming", "needs attention", "done", "canceled", a name or a request key);
   - `get-handover` (input `request`: a request key).

   A development build adds `_development` to each name.

## If something looks wrong
- **No panel on the request:** Last Day only tracks request types turned on in step 2, and only requests raised after that. Raise a new one.
- **"Who is leaving?"** No single active person matched the request. Choose the person in the panel.
- **A row with "Needs a new owner":** nobody had evidence and there is no manager. Use **Change**. Scheduling waits until every thing has an owner.
- **"More than 100 pages":** each run takes up to 100 pages, filters or dashboards of a kind. The request stays open, and **Hand over now** takes the next ones.
- **"Broken" in the Done check column:** a check left by an earlier install of Last Day. Click **Repair** (or **Remove**).
- **"Only Jira admins…":** the actions and the agent need the Jira admin permission.
