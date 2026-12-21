# Production build: installed on the demo site and eligible for Runs on Atlassian (21 Dec 2026)

`scripts/deploy_prod.sh` swaps in the production manifest (`scripts/prod_manifest.py`), lints it, deploys it and runs `forge eligibility`, then puts `app/manifest.yml` back. The production manifest drops the development test harness (a web trigger) and the user-event recorder used only to seed demo data, so the app has no way to send data out of Atlassian.

**Production 2.6.0** (deployed 11:54 UTC) is the build to share. It replaced the development build on the demo site at 11:10 UTC and was walked by hand the way a judge will use it: [production-judge-path.md](production-judge-path.md).

```
No issues found.
Deployed Last Day to the production environment.
ℹ The version of your app [2.6.0] that was just deployed to [production] is eligible for the Runs on Atlassian program.
Checking eligibility...
ℹ The version of your app [2.6.0] that's deployed to [production] is eligible for the Runs on Atlassian program.
```

| Version | Deployed (UTC) | What changed |
|---|---|---|
| 2.1.0, 2.2.0 | 09:50, 10:01 | The same code as development 4.22.0. |
| 2.3.0 | before 11:10 | The Done check passes work items Last Day does not track; the admin page can remove it; handed-over rows hide their present-tense reason (DECISIONS 34, 39). |
| 2.4.0 | about 11:15 | The admin page finds a check left by another install ("Broken") and repairs it (DECISIONS 35). |
| 2.5.0 | about 11:28 | Confluence page search follows its cursor; a list stopped at its limit keeps the request open (DECISIONS 37, 38). |
| 2.6.0 | 11:54 | A row with no new owner says why; the log's Teamwork Graph count includes only graph-backed owners and logs graph errors; the Rovo starter names Mitch Davis (DECISIONS 40). |

`forge install list` shows one installation on the demo site, for Jira and Confluence, "Up-to-date": minor versions reach it by themselves. Development is not eligible for Runs on Atlassian only because of the test harness web trigger (DECISIONS.md, entry 9).
