# Decisions

Each entry: the decision, then why. Newest last.

1. **2026-12-20 — Host demo leaver requests in our own JSM project `LVG` created from Atlassian's HR template (`simplified-hr-service-desk`).**
   Why: the shared site's HR project belongs to the demo data and other apps; the HR template ships a standard "Offboard an employee" request type (407) with a last-working-day field, so the app keys off a real, standard template instead of a custom form. The project lead is our account and the default assignee is Unassigned.

2. **2026-12-20 — Automation rules are listed as an admin check, not detected.**
   Why: the Automation REST API states Forge and OAuth2 apps cannot access it. Guessing rule actors from issue history would be unreliable, and faking detection would mislead judges and users. The product says so plainly and links the admin to the rule list.

3. **2026-12-20 — Working product name "Last Day".**
   Why: it names the core idea (the handover runs on the leaver's last day) and is unused among the ~1,390 existing entries; "Handover"/"Loose Ends"-style names are taken. In-product labels stay plain ("Ownership handover").

4. **2026-12-21 — Never modify objects we did not create on the shared demo site.** Scans of demo personas (e.g. Alana Grant) are read-only; one-click fixes are demonstrated only on objects in LVG that we create and label as synthetic demo data.
   Why: seven apps share the site, and SHARED-BRIEF forbids changing others' objects.

5. **2026-12-21 — The shared Atlassian account is never used as a demo leaver.**
   Why: all seven apps use the same account, so it owns other apps' projects and filters; a handover run on it would touch other teams' work.
