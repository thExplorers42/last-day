# Last Day · What survives an Atlassian Cloud departure?

Research snapshot · 2026-12-21. Dates are publication or update dates where displayed. Undated support pages are **UNVERIFIED** for publication date. Community dates use source metadata. Votes are a snapshot, not a measure of incidence.

## A. Documented behaviour and recovery

[Managed account deactivation](https://support.atlassian.com/user-management/docs/deactivate-a-managed-account/) blocks access across organizations and preserves personal data for reactivation. Site suspension, removal, account deletion and simply leaving a job are distinct events. Reports below retain those distinctions. A JAC issue is evidence of a reported case or request, not a product guarantee.

| Dependency | What the evidence supports | Current response and scope |
|---|---|---|
| Jira automation actor | [Atlassian KB (2025-09-26)](https://support.atlassian.com/automation/kb/automation-rule-actor-vs-automation-rule-owner/) says the actor performs actions and needs permission. [Community respondent](https://community.atlassian.com/forums/discussion/2200997/jira-rule-vs-disabled-user) reports failure for a disabled actor. No verified universal audit error. | Global admin → Jira settings → System → Automation flows → … → [Transfer user](https://support.atlassian.com/cloud-automation/docs/transfer-jira-automation-rules-from-one-user-to-another/) → preview → submit. One source and replacement across flows, including actor, owner and user pickers. The dedicated procedure contradicts the older KB on actors. Update connection owners manually. |

## C. Public requests and bugs

JAC REST snapshot. Votes attach to the issue, including when quoting a comment. Status and resolution are separate. Titles are from Jira.

| Key | Title | Votes | Status | Created |
|---|---|---:|---|---|
| [AUTO-2008](https://jira.atlassian.com/browse/AUTO-2008) | Ability to add Service Accounts as actors/Owners for Jira & Confluence Automation | 218 | Gathering Interest | 2025-08-15 |
| [AUTO-109](https://jira.atlassian.com/browse/AUTO-109) | Improve notifications for Automation admins - ability to select other recipients to receive notifications, notify of missing rule Owners on my site/instance, notify the user if the scheduled rule gets disabled after 10 consecutive failures | 121 | Gathering Interest | 2022-03-03 |
| [JRACLOUD-84210](https://jira.atlassian.com/browse/JRACLOUD-84210) | When removing a user, change the ownership of filters/dashboards instead of moving them to trash. | 72 | Gathering Interest | 2021-08-23 |
| [JRACLOUD-47656](https://jira.atlassian.com/browse/JRACLOUD-47656) | As an Admin, I would like to bulk change ownership of filters and dashboards | 46 | Gathering Interest | 2015-12-07 |
| [CONFCLOUD-73843](https://jira.atlassian.com/browse/CONFCLOUD-73843) | Ability to archive/delete/remove Spaces (including Personal) created by a deactivated user/employee | 37 | Gathering Interest | 2022-04-08 |
| [CONFCLOUD-76534](https://jira.atlassian.com/browse/CONFCLOUD-76534) | Support bulk change of Page owners via Automation for Confluence | 26 | Closed (Fixed) | 2023-08-23 |
| [AUTO-49](https://jira.atlassian.com/browse/AUTO-49) | Better handing of deleted / inactive user, rather than failing the rule execution, e.g. ability to choose if a failed Assignee step should skip the entire rule execution, log error when rule fails | 17 | Gathering Interest | 2022-08-23 |
| [JRACLOUD-97525](https://jira.atlassian.com/browse/JRACLOUD-97525) | Allow Jira Cloud admins to view, manage, and reassign filter subscriptions owned by other users and deactivated accounts | 11 | Gathering Interest | 2026-02-18 |
| [JRACLOUD-83716](https://jira.atlassian.com/browse/JRACLOUD-83716) | Can't delete a filter subscription created by a removed user - entire filter must be deleted | 10 | Gathering Impact | 2024-05-06 |
| [JSDCLOUD-13020](https://jira.atlassian.com/browse/JSDCLOUD-13020) | Ability to remove deactivated users from the approval list | 8 | Gathering Interest | 2023-08-31 |
| [JRACLOUD-33482](https://jira.atlassian.com/browse/JRACLOUD-33482) | Ability to deactivate Project Lead (in case user retires, leaves the company, old project) | 3 | Closed (Won't Do) | 2013-06-13 |
| [AUTO-2297](https://jira.atlassian.com/browse/AUTO-2297) | Ability to report on and bulk transfer all Automation rules owned by or acting as deactivated users (site-wide) | 2 | Gathering Interest | 2026-04-07 |
| [JRACLOUD-71516](https://jira.atlassian.com/browse/JRACLOUD-71516) | Can't identify inactive user as Project lead inside the project’s settings and list | 2 | Closed (Won't Fix) | 2019-02-06 |
| [JSDCLOUD-14467](https://jira.atlassian.com/browse/JSDCLOUD-14467) | The automation rule should fail when the deactivated users are added to the approvers' list | 2 | Gathering Interest | 2023-11-09 |
| [CONFCLOUD-79444](https://jira.atlassian.com/browse/CONFCLOUD-79444) | Support the bulk change of page ownership without filters in the content manager. | 2 | Gathering Interest | 2024-09-02 |
| [JRACLOUD-99205](https://jira.atlassian.com/browse/JRACLOUD-99205) | Jira boards' settings fail to open when the board/filter owners are null or invalid | 1 | Gathering Impact | 2026-08-17 |
| [JRACLOUD-98692](https://jira.atlassian.com/browse/JRACLOUD-98692) | Ability to update board owner in Jira Cloud | 1 | Gathering Interest | 2026-06-26 |
| [JRACLOUD-67378](https://jira.atlassian.com/browse/JRACLOUD-67378) | Filter Subscription emails should not be sent to deactivated users. | 0 | Closed (Cannot Reproduce) | 2017-08-16 |
| [JRACLOUD-92206](https://jira.atlassian.com/browse/JRACLOUD-92206) | Notification for Deactivation of Component Owners | 0 | Closed (Timed out) | 2025-02-04 |
