# Last Day

Someone quits. At 5:30, their work changes hands.

## The problem

When someone leaves a company, their account is switched off, but their name stays on things the team needs. The next morning an approval is stuck, a page has no owner, and Jira (the team's to-do tracker) may refuse to create new work.

## What it does

- HR files the usual "Offboard an employee" request, and Last Day lists what that person owns.

![The offboarding request with a panel saying Ryan Lee owns 15 things](devpost/gallery-1-request.png)

- It suggests a new owner for each thing and says why.

![Suggested new owners, each with a reason](devpost/gallery-2-why.png)

- The request can't be closed while things still belong to the person leaving.

![Jira refuses to close the request because 12 things still belong to Ryan](devpost/gallery-3-done-check.png)

- After one click from a Jira admin, it hands things over at 5:30 pm on the last working day (or right away), checks each change, and posts a receipt.

![The receipt: 12 things handed over and checked](devpost/gallery-4-receipt.png)

- Ask "Is it safe to deactivate Mitch Davis?" in Rovo, Atlassian's AI chat, and it tells you what they still own.

![Rovo answers: not yet, 115 things still belong to him](devpost/gallery-5-agent.png)

The people and work shown are demo data.

## How it's built

Last Day runs entirely on Forge, Atlassian's platform for apps, and sends nothing outside Atlassian. It uses the Teamwork Graph (Atlassian's map of who works on what) to help pick new owners.

![Architecture: requests, the panel and Rovo or MCP lead to Last Day on Forge, which works with Jira, Confluence, Assets and the Teamwork Graph](devpost/diagram-architecture.png)

## Try it

- [Install Last Day](https://developer.atlassian.com/console/install/318cbe77-0726-4a08-bb1a-9c1f1d3f95e8?signature=AYABeEfLZDOw%2FoiY2YXVGYEq4isAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBLGVfiKe%2BFPl5pYgD2An%2BnQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDAdp%2BNc0tlDPRHKV3QIBEIA76PBCNdaUFfTfahwcaifK4%2BY7ZtNBcjQvYxZfKvPHvRZuH%2FW799mv6lH5exzrjER37yDuOnZIa6adPHoAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgHTLf5IPpngHz64%2BCDsVVBiAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMe%2BArTHs4nXp7pW4AAgEQgDu94RUbD9MD%2FWm3rht%2Fq969eDa24rhp2MsatQ7%2F5Bh5zZ44pSWE%2F7JxmbTVaCfjcys4K1%2Fo3%2BZlIZWySgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAfxySNZQB7e0ouTspIQWZJ8AAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAy%2FaesQO6qAMyMx39ACARCAOyTRKCKJ5g858NwSd%2BuK60rxcYq0u%2BdQwqAfiXgDGe4FT8foFZkYhq3tyWFplEYULsrosc7yiieVG2XjAgAAAAAMAAAQAAAAAAAAAAAAAAAAABKm%2FlZl4ugtRenD4mshixP%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADLMsNjWEv6LPXad%2BdPfSKDhTte3YgiT8BEb%2BtvSUCMyhymQWDEl70XSo6SEqu8zKsCK1Ej4cw16s8lmLODPuIrNC6U%3D&product=jira&product=confluence)
- [Code on GitHub](https://github.com/thexplorers42/last-day)
- To let outside AI tools ask Last Day questions (over MCP, a shared way for AI tools to connect): admin.atlassian.com → Apps → Sites → your site → Connected apps → **Last Day** → View app details → **Expose tools to MCP-compatible apps** → Enable.
- [Step-by-step guide for judges](https://github.com/thexplorers42/last-day/blob/main/submission/JUDGE-INSTALL.md)

## Category and bonus

Category: Apps for Business Teams. Bonus: **Best apps with Teamwork Graph integration.** Last Day reads the Teamwork Graph to pick new owners: who is assigned the project's work now, who else edits each page, and which team is linked to the space. The panel shows that reason on every row it decided. (Rovo and MCP work too; the form takes one bonus.)
