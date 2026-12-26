# CYLUS backend stabilization report

## Executive decision

| Question | Verdict |
|---|---|
| Backend ready for frontend integration | **YES**. Use [the API handover](BACKEND_API_HANDOVER.md). Completion now needs a participant credential. |
| Local automated regression tests passed | **YES**. 304 tests and the Functions smoke script passed. |
| Backend ready for isolated staging deployment | **YES** at source level, conditional on the new project, test secrets and configuration in [the release checklist](RELEASE_CHECKLIST.md). No environment was provisioned or validated remotely. |
| Verified for real production payments | **NO**. Actual deployed runtime, provider delivery, reconciliation, IAM, capacity and operational checks remain open. |

The inherited reservation and payment transactions, Razorpay Checkout, Firebase Authentication, ticket signatures, email provider and staff model remain in place. The main change is durable discovery of unresolved orders and fulfillment work. Signed capture notifications schedule recovery in Firestore. Independent polling can confirm an order without either browser or webhook. [Payment lifecycle](PAYMENT_LIFECYCLE.md) describes the state machine, limits, indexes and exception handling.

## Baseline and scope

- Clean main and origin/main at 9aee93497a2b5d6594908d5c70f352b39dc2f1da, attendance CSV export, origin ieeesbvjec/cylusportal.git. No starting uncommitted changes. Git could not resolve efe0b50. No reset, checkout, fetch, deployment, push or migration was performed.
- The tree is pre-archive. No functions/shared/event-mode.js. HTTP registration, retry, verification, webhook, completion, ticket and staff routes existed. Expiration was scheduled. No blanket reopening was needed.
- Original default project vyora-a76f9 and Hosting site vyora were active configuration. Local scripts referenced demo-vyora-26. Vite used the old demo URL. Client Firebase values were environment driven. Bootstrap and staff provisioning used ambient project selection. No dedicated production deployment script was found.
- Node 22.23.1. Installed the existing lockfiles offline with lifecycle scripts disabled. No dependencies upgraded. Initial sandbox runs could not bind Supertest listeners or emulator ports. Outside the sandbox the normal emulator ports were occupied. A temporary config with separate loopback ports, a clean CLI home and the existing demo identifier enabled the baseline. Tests used mocked providers. No live Firebase, provider orders, mail, refunds or production secrets were used.
- The implementation sequence was isolation and authorization, webhook and order recovery, scheduled payment and fulfillment work, targeted reporting, then regression and handover. No event-specific eligibility policy was invented.

## Verified findings

References below use paths relative to functions/src unless specified. Locations refer to the stabilized tree or explicitly to the baseline.

| Priority and evidence | Failure and effect | Resolution, compatibility and regression coverage |
|---|---|---|
| P0 · baseline .firebaserc:3, firebase.json:16, scripts/bootstrap.js:9 | Ambient deployment and setup could reach the original project. | Removed default and site, added project matching hooks and local-only setup guards. Test missing, inherited, wrong and matching project IDs. Deployment workflow changes. |
| P0 · baseline index.js:65, app.js:39, services/webhook.js:6 | Factory returned a function while Express expected an object. The original test wrapped it differently. Parsed Firebase JSON could also invalidate genuine signatures. | Wire the factory correctly and verify exact bytes, with strict hex length. Tested runtime emulator, whitespace, modification, missing, invalid and odd-length signatures. |
| P0 · services/payment.js:415–470 and services/webhook.js:20 | Synchronous capture processing included external I/O and fulfillment. Failure writes could overwrite CAPTURED and erase review flags. | Transactional capture queue, owned order lookup, duplicate event handling and monotonic failure writes. Test foreign orders, duplicate events and stale failure. Provider outcomes changed. |
| P0 · services/checkout.js:179,391 and services/razorpay.js:4 | CREATING had no takeover, and an invalid order could survive a failed catch-path check. An interrupted request could strand a seat or risk duplicate creation. | Two-minute owner lease, validated receipt lookup and stable receipt retry. Eight-second SDK transport timeout. Tested pre/post-request crash, gateway uncertainty and concurrent submissions. Retry may return 409 while leased. |
| P0 · services/payment.js:47,126, services/manual-reconciliation.js:128,203, services/recovery.js:11 | No independent capture discovery. Manual reconciliation already handled reallocation. Browser and webhook loss could hide a paid expired order. | Reused validator and reallocation transaction. Added price, ID, ownership, eligibility and duplicate checks, automatic due dates and staff audit records. Tested missing callbacks, expiry, full capacity, ambiguity, wrong amount/currency, timeout, commit abort, overlapping workers and concurrent manual recovery. Existing immediate late callback stays a review response. |
| P0 · services/registration.js:108,183,206 and services/complete-registration.js:42 | Matching data could enroll a stranger's token. ID alone could submit health details and acceptance. | Retained existing authorized hashes, removed enrollment, checked ownership inside transactions. Completion accepts a participant or current ticket-view credential. Positive recovery fixtures use authorized credentials. Added foreign-token, write-once and link-ownership tests. Required frontend change. |
| P1 · services/confirmation-email.js:54,114, services/ticket.js:97,197 | Lost ticket/email work, replay past provider retention, full registration returned on a no-op email retry, and separate ticket/holder reads during transfer. | Due work on confirmation and transfer, bounded retry and provider replay window, minimal result and consistent credential reads. Tested throttling, expired claims, issuance failure, version rotation, repeated sends and private-field exclusion. |
| P1 · app.js:30–90, middleware/participant-limit.js:5, routes/admin.js:150 | No shared participant quotas. Closing everything together would obstruct recovery. Manual reconciliation lacked consistent attempt logging. | Independent switches, hashed Firestore buckets and audited ADMIN action. Test quota expiry, closed creation with continuing recovery, paused webhook and staff denial. Handle 429/503. |
| P1 · services/admin-reporting.js:338–440, services/checkin.js:232–299 | Detail read unrelated collections. Polling recomputed full summaries. | Targeted joins, optional cursor pages, aggregate attendance counts, reduced projections and short caches. Test page boundaries, detail evidence, query counts, cache reuse and check-in bursts. Allow bounded summary staleness. |

**Already working or not applicable.** The prior archive restrictions were absent. Registration closure already allowed the dedicated retry and status paths. Server pricing, HMAC comparison, participant token hashing, ID-keyed payments, transactional capacity and duplicate locks, expiration ownership checks, manual reallocation, QR credential rotation, email version keys and staff authorization were present. Client Firestore access remains denied. ADMIN was already required for financial reconciliation. Active coordinators are explicitly tested for CSV and email retry. No evidence established the cause of earlier Firebase quota incidents.

**Deferred or blocked.** Event decisions include pricing, self-reported IEEE eligibility, workshops, accommodation, capacity, staff data scope, identity/branding and terms. Do not open sales with inherited defaults. P2 work includes advanced search, full reporting materialization, frontend polling controls, historical schema conversion and dependency modernization. There is no migration of old registrations. Existing IDs and branding remain visible until a separate approved event adaptation. There is no self-service token reset or automatic refund.

## Operations and costs

Estimates below count application document reads, excluding the staff profile read, minimum empty-query charges, aggregate index billing, retries, network and metadata. These are estimates, not measurements. Let R be registration count, P payments, C check-ins, A staff, F confirmed participants, S selected checkpoint and prerequisite documents, E event/workshop check-ins and U distinct staff referenced.

| Endpoint or job | Before | After |
|---|---|---|
| Registration detail | R + P + C + A | One registration plus its attempts, check-ins and referenced staff. For R=200, P=150, C=400, A=10 and one attempt, two check-ins and two staff, about 760 to 6. |
| Dashboard | R + P + C + A + 4 | R + P + 4 and two aggregate queries on cache miss. Zero report reads for a warm hit within 15 seconds. |
| Registration list and CSV | R + P + C + A | R + P + E + U for legacy full list or intentional export. A page loads at most 25 registrations plus related attempts, visits and staff. |
| Attendance summary | R + S per poll | F + S on cache miss, zero report reads for a warm hit within ten seconds. Local check-in clears cache. Other instances may lag. |
| Participant search and tickets | R plus all tickets | F plus active tickets. Substring matching remains roster-based. |
| Scheduled recovery | No independent worker | Two indexed scans of at most 20 candidates each every two minutes. Claim and finish each normally cost one read and one write, plus actual verification and fulfillment. Two provider order reads plus known payment IDs per associated order. |
| Abuse protection | Completion only | One or two bucket reads and writes per protected participant request. Blocked requests do not increment. |

Measured locally, the Day 2 emulator test retains 3, 3 and 5 initial queries by checkpoint and verifies zero additional queries on a repeated cached read. Projection reduces transferred fields, not billed document count. The legacy UI still requests the entire list for local filters, and dashboard misses still process all registration and payment projections. Adopt paging with corresponding filter semantics, pause hidden-page polling and measure actual deployment usage before claiming savings. No UI polling interval was changed.

## Test evidence

| Suite | Baseline | Final |
|---|---:|---:|
| Root JS tests via npm test | 67/67 | 67/67 |
| Functions unit tests via npm test | 63/63 | 66/66 |
| Auth and Firestore via npm run test:emulator | 151/151 | 171/171 |
| npm run test:functions-emulator | Not run before edits, no local mock secret fixture | Passed bootstrap twice, routing, auth rejection and exact signed bytes reaching unknown-order lookup |

No final failures or skips. Intermediate runs exposed a closure error-order regression, misplaced summary-cache code and a query counter mock missing select support. These were corrected and all suites rerun. Existing business assertions were retained. Insecure recovery fixtures were updated to use authorized credentials and tested separately for denial. Baseline warnings included deprecated node-domexception, uuid and glob, emulator instance overlap warning for the prior demo name, and metadata lookup warnings. The Functions CLI warns about firebase-functions currency. The smoke test intentionally produces an unknown-order error log. No upgrade was attempted.

## Change inventory

- .firebaserc, firebase.json, .gitignore, package.json, vite.config.js and src/firebaseClient.js remove inherited targets, guard deployment, isolate emulator commands and keep local proxy/Auth ports aligned. The sole src edit is the loopback Auth port. No visual files changed.
- functions/.env.example and functions/.secret.local.example supply nonsecret settings and dummy smoke values. functions/scripts/check-project.js, local-project.js, bootstrap.js and provision-admin.js guard project and emulator use.
- Under functions/src, firebase.js rejects the inherited project. index.js wires handlers, switches and scheduler. config/operations.js defines flags. app.js handles raw bytes, authorization context and safe errors. middleware/participant-limit.js enforces quotas. routes/admin.js gates operations and provides pagination and ADMIN evidence.
- Under functions/src/services, registration.js and complete-registration.js enforce ownership. checkout.js, razorpay.js and expiration.js coordinate receipt recovery, transport and deadlines. payment.js, signatures.js, webhook.js, manual-reconciliation.js and recovery.js handle verified evidence, queueing, transactional reconciliation and retries. ticket.js, manual-ticket.js, ticket-transfer.js, confirmation-email.js and email-provider.js protect credentials and recover delivery. admin-reporting.js and checkin.js optimize reporting.
- Under functions/test, local-only.js guards loopback test execution, functions-smoke.js checks actual emulator routing, and unit/app.test.js covers webhook bytes, switches and deployment checks. Under emulator, admin.test.js, completion.test.js, confirmation-email.test.js, manual-reconciliation.test.js, payment.test.js, registration.test.js and ticket-checkin.test.js cover the changes above. manual-ticket.test.js and ticket-transfer.test.js also use the guarded project.
- Under documentation, this BACKEND_STABILIZATION_REPORT.md, BACKEND_API_HANDOVER.md, PAYMENT_LIFECYCLE.md and RELEASE_CHECKLIST.md cover implementation, contracts, data and operations. No Firestore rule, composite index, lockfile or package version change was necessary.

## Release boundary

Use [the checklist](RELEASE_CHECKLIST.md) for exact Firebase, Razorpay and email configuration, staged acceptance and incident handling. The scheduler, real proxy chain, trusted source IP behavior, SDK timeout path, account-specific receipt guarantees, webhook retries, actual provider delivery and production read costs still need isolated verification. An order can receive funds after bounded discovery ends. Keep webhooks and manual settlement review active after closing registrations. Do not accept real payments based on local results.
