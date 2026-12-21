# Production build: deployed and eligible for Runs on Atlassian (21 Dec 2026, 10:01 UTC)

`scripts/deploy_prod.sh` swaps in the production manifest (`scripts/prod_manifest.py`), lints it, deploys it and runs `forge eligibility`, then puts `app/manifest.yml` back. The production manifest drops the development test harness (a web trigger) and the user-event recorder used only to seed demo data.

Production 2.2.0 has the same code as development 4.22.0. That includes the fix that keeps approved owners at the last check, the agent's wording about who ticked each check, the "project" wording on the admin page, and the Teamwork Graph count in the scan's log line. (2.1.0, deployed at 09:50, had everything except the log line.)

```
✔ Deployed
Deployed Last Day to the production environment.
ℹ The version of your app [2.2.0] that was just deployed to [production] is eligible for the Runs on Atlassian program.
Checking eligibility...
✔ Checking eligibility...
ℹ The version of your app [2.2.0] that's deployed to [production] is eligible for the Runs on Atlassian program.
```

`forge lint -e production` reported no issues before the deploy. Development is not eligible only because of the test harness web trigger (DECISIONS.md, entry 9).
