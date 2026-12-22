# Last Day

*Quit at 5:30 and nothing breaks tomorrow.*

## Inspiration

Someone leaves, and their account is switched off. The next morning Jira won't create a bug, because its default owner is gone.

## What it does

HR files the usual offboarding request. Last Day finds everything that person owns and other people depend on, in Jira and Confluence.

![The Ownership handover panel: a map from Ryan Lee's 14 things to three new owners and three manual checks.](devpost/gallery-1-request.png)

It asks Atlassian's Teamwork Graph who already works on each project, page and space, and shows the reason on every row.

![The list of things with a new owner and a reason for each, such as "Assigned 3 Payments Platform work items in the last 90 days (Teamwork Graph)".](devpost/gallery-2-why.png)

An admin approves once. Until the handover is done, the request can't close.

![Jira's Transition failed message: 11 things still belong to Ryan.](devpost/gallery-3-done-check.png)

At 5:30 pm on the last day, everything changes hands and gets checked. If HR moves the date, the handover moves too.

![The receipt on the request: 11 things handed over and checked, listed by new owner.](devpost/gallery-4-receipt.png)

Rovo or any MCP client can ask: is it safe to switch this person off?

![Rovo's answer: not yet, 11 things still belong to Ryan, grouped by who takes them over.](devpost/gallery-5-agent.png)

## How we built it

One Forge app across Jira Service Management, Jira, Confluence, Assets and Rovo. It reads the Teamwork Graph to pick new owners, and checks every change with the products' own permission checks. Nothing leaves Atlassian.

![How HR, a Jira admin and an outside identity job reach Last Day, and what it reads and changes.](devpost/diagram-architecture.png)

## What's next

Tell each new owner what they now have, find people who left before Last Day was installed, and hand over automation flows once Atlassian lets apps read them.

## Links

- [Install Last Day](https://developer.atlassian.com/console/install/318cbe77-0726-4a08-bb1a-9c1f1d3f95e8?signature=AYABeEfLZDOw%2FoiY2YXVGYEq4isAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBLGVfiKe%2BFPl5pYgD2An%2BnQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDAdp%2BNc0tlDPRHKV3QIBEIA76PBCNdaUFfTfahwcaifK4%2BY7ZtNBcjQvYxZfKvPHvRZuH%2FW799mv6lH5exzrjER37yDuOnZIa6adPHoAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgHTLf5IPpngHz64%2BCDsVVBiAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMe%2BArTHs4nXp7pW4AAgEQgDu94RUbD9MD%2FWm3rht%2Fq969eDa24rhp2MsatQ7%2F5Bh5zZ44pSWE%2F7JxmbTVaCfjcys4K1%2Fo3%2BZlIZWySgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAfxySNZQB7e0ouTspIQWZJ8AAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAy%2FaesQO6qAMyMx39ACARCAOyTRKCKJ5g858NwSd%2BuK60rxcYq0u%2BdQwqAfiXgDGe4FT8foFZkYhq3tyWFplEYULsrosc7yiieVG2XjAgAAAAAMAAAQAAAAAAAAAAAAAAAAABKm%2FlZl4ugtRenD4mshixP%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADLMsNjWEv6LPXad%2BdPfSKDhTte3YgiT8BEb%2BtvSUCMyhymQWDEl70XSo6SEqu8zKsCK1Ej4cw16s8lmLODPuIrNC6U%3D&product=jira&product=confluence)
- [Code on GitHub](https://github.com/thexplorers42/last-day)
- [Judge guide, about 10 minutes](https://github.com/thexplorers42/last-day/blob/main/submission/JUDGE-INSTALL.md)

## Bonus

**Best apps with Teamwork Graph integration.** Last Day reads the Teamwork Graph to pick new owners: who is assigned the project's work now, who else edits each page, and which team is linked to the space. The panel shows that reason on every row the graph decided. The Rovo agent and MCP tools work too; the form takes one bonus.

The people and work shown are demo data.
