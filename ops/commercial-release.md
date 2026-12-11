# Commercial release and production launch

Read [the asset audit](../docs/ASSET_AUDIT_2026.md), [market evidence](../docs/INDIA_MARKET_2027.md) and [commercial architecture and launch strategy](../docs/COMMERCIAL_ARCHITECTURE.md) with this runbook. The commercial release is the repository-root site plus the founder queue at `/control`. The licensed execution and exchange environments have independent approval and release processes.

## Deploy and verify

1. Use the existing Vercel project `inr-set-settled`, the repository-root configuration and Node 24. The project metadata lists both production domains and the intended apex redirect. Keep `www.inrsettle.com` as canonical. Verify apex DNS, TLS and a path-preserving permanent redirect. The apex did not resolve in the audit environment. Add the established repository scope and brand assets to the reviewed revision. Use a protected preview and a separate database for preview testing. [Vercel project configuration](https://vercel.com/docs/project-configuration/vercel-json)
2. Create an isolated PostgreSQL database or provider branch for the commercial queue. Configure encrypted backups, a recovery window, access logging and TLS with certificate verification. Apply [the migration](../landing/sql/001-commercial.sql) with a migration role using `psql -X -v ON_ERROR_STOP=1 -f landing/sql/001-commercial.sql` on the intended database. The transaction creates only the `commercial` schema and its tables. Repeat the deployment on a clean preview database before use in production. Do not attach the sandbox settlement database.
3. Create a dedicated, non-owner database login through the chosen provider. Grant only the following privileges to the application login, here named `inrsettle_commercial_app`. The app uses a short-lived pool and works with a connection pooler that supports PostgreSQL transactions and session configuration. Verify the grants using that login before enabling traffic.

```sql
GRANT USAGE ON SCHEMA commercial TO inrsettle_commercial_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON commercial.opportunity TO inrsettle_commercial_app;
GRANT SELECT, INSERT ON commercial.event TO inrsettle_commercial_app;
GRANT USAGE ON SEQUENCE commercial.event_id_seq TO inrsettle_commercial_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON commercial.rate_window TO inrsettle_commercial_app;
GRANT SELECT, INSERT, DELETE ON commercial.session TO inrsettle_commercial_app;
```

4. Register a dedicated GitHub OAuth application for this environment with an exact `https://<host>/control/callback` HTTPS callback and no repository scope. Disable wildcard callbacks if available. Set the numeric user ID of the intended founder account and enable strong GitHub MFA. The service uses the access token only to identify the account. Verify that the GitHub account and tenant administering these settings are authorised to store and handle applicant information. [GitHub OAuth documentation](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps)
5. Configure server-side variables below with scope by environment. Generate two independent 32-byte random secrets with an approved secret tool and store them as 64 hexadecimal characters. Keep preview email, credentials and data synthetic. Existing variables for `/app` and the legacy contact handler are documented in [the site deployment runbook](../landing/DEPLOY.md).

| Variable | Value or purpose |
| --- | --- |
| `COMMERCIAL_SITE_URL` | Exact HTTPS origin for this deployment, production `https://www.inrsettle.com`. |
| `COMMERCIAL_DATABASE_URL` | Dedicated least-privilege PostgreSQL URL. Set it as a sensitive value. |
| `COMMERCIAL_OAUTH_CLIENT_ID` | Registered GitHub client ID for the deployment. |
| `COMMERCIAL_OAUTH_CLIENT_SECRET` | GitHub client secret. Set it as a sensitive value. |
| `COMMERCIAL_OWNER_ID` | Immutable numeric GitHub account ID of the authorised founder. |
| `COMMERCIAL_AUTH_KEY` | Independent secret for OAuth state and CSRF. |
| `COMMERCIAL_RATE_KEY` | Independent secret for short-lived keyed network identifiers. |
| `COMMERCIAL_INTAKE` | Set `enabled` after readiness and founder login have been accepted. Otherwise public intake reports temporary unavailability. |
| `COMMERCIAL_INRP2P_INTRODUCTIONS` | Keep unset until the legal basis, consent process and the exchange’s operator handoff are confirmed in writing. |

6. Deploy a protected preview. Confirm `/control` denies anonymous access and permits the named account. Verify wrong-identity rejection, short sessions, sign-out, audit trail, mobile display, secure cookies, cache headers and no indexing. Check that `/app` still uses its independent preview mechanism.
7. Enable intake in the preview and submit synthetic merchant, payment, liquidity and desk briefs. Confirm the same reference appears in the queue, attribution is correct, the partner checkbox is optional and recorded, blocked activities are refused, failed storage gives no success, and retries create a single record. Exercise an update, stale write, logout and permissioned erasure. Validate the apex redirect, `/contact`, documentation, sitemap, status page and functional deployment rewrites. Confirm the Vercel forwarded IP header and add platform-level abuse rules for the public intake and login if available. [Vercel request headers](https://vercel.com/docs/headers/request-headers)
8. Approve production data handling and agree who monitors enquiries. At launch check the queue daily, schedule follow-ups inside each opportunity and run retention maintenance at least weekly. Replace test briefs with real submissions only after the preview sign-off. Treat completed activity and revenue as reconciled commercial facts, and put approved reference IDs in notes instead of bank evidence or raw identity records.
9. Confirm a rollback target before promotion. On intake incident disable `COMMERCIAL_INTAKE`, preserve the database, redeploy the known-good site or revert to the earlier deployment, and verify the status and public contact path. Existing finance systems remain separately operated. In an access incident revoke the OAuth credentials and commercial database sessions, rotate keys and review access. Restore affected rows only in a new database or branch after approval.

## Retention and operations

Only the named operator accesses briefs. Use the protected database and backups for all operational data. Do not log applicant text, emails, access tokens or database URLs. Run in-product retention maintenance for abandoned new or declined applications and remove expired sessions and rate-limit keys. Retain active relationship data and audit references only as required by agreements and applicable obligations. Confirm the backup expiry and deletion process with the hosting provider. For a validated erasure request, the control center removes the opportunity and its linked audit records with a version check.

If the approved commercial database platform enforces location, contract or access requirements for the data controller, configure them before accepting actual submissions. Keep account/identity documentation in approved diligence tools outside the commercial brief. Use the founder’s mail client for asynchronous contact and confirm the destination and data before any INRP2P handoff.

## Separate financial launch gates

| Gate | Evidence required |
| --- | --- |
| India commercial intake | Production PostgreSQL and least-privilege role, confirmed production OAuth, technical acceptance and privacy sign-off, abuse controls, DNS and release/rollback mapping. |
| Provider sandbox | Approved access and named sandbox credentials. Demonstrate the agreed representative scenarios, including reconciliation and loss of response. Saber credentials and partner acceptance were outside this release. |
| Authorised gateway, payouts or PA-CB route | Written legal analysis per role and route, applicable authorisations, approved bank/AD or provider agreements and settlement accounts, due diligence, AML and operational monitoring, reconciliation and tested exceptions. |
| INRP2P relationship | Written operator approval and partner terms, law and banking review for the exact scope, custody and AML evidence, consent and named data recipients. A public venue site or local desk code establishes no authority to process INRSettle merchant payments. |
| Live transaction control | Production identity and roles, key custody, provider callbacks, limits, funding and recovery drills, incident procedures and launch sign-off by the authorised parties. |

The first commercial campaign is an evidence-focused corridor and reconciliation review for India-linked B2B exporters and authorised PSP relationships. VDA and non-wagering entertainment inquiries receive enhanced review. Real-money gaming, betting, account rental and circumvention remain outside scope.
