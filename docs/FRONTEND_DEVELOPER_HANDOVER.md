# CYLUS frontend developer handover

## Start here

The assignment is visual design in an existing React/Vite application. Keep payment, registration, recovery, ticketing, authentication and staff workflows intact. Read [root instructions](../AGENTS.md), [frontend instructions](../src/AGENTS.md), [backend instructions](../functions/AGENTS.md) and [the ownership register](PROTECTED_FILES.md). Give a new Codex session the design brief and these paths. Ask it to list proposed files by category before editing.

**Two existing integration gaps require owner decisions.**

1. Public registration is closed in the frontend. `src/main.jsx` redirects `/register` to `/#register`, a marketing section rendered by `src/RegisterPage.jsx`. Separately, `src/App.jsx` renders `src/RegistrationClosedPage.jsx` at `/registration`. The payment form in `src/RegistrationPage.jsx` is not mounted there. Preserve the closed calls to action, `src/registrationAvailability.js` and its test. Opening sales requires coordinated frontend and backend approval.
2. `src/registrationApi.js` currently calls `complete(values)` without a credential. The server requires an authorized registration token or current ticket-view token. An otherwise valid submission can therefore return `REGISTRATION_NOT_FOUND`. Report the integration gap. Do not expose credentials, add an alternate request or weaken server validation to make the page appear successful.

Use approved CYLUS copy and assets. Do not infer dates, fees, membership rules, availability, policies or ticket formats from inherited VYORA content. Preserve existing identifiers, storage keys and route names. Avoid bulk search-and-replace.

## How to work locally

1. Start from the owner-agreed, up-to-date local `main` containing the handover. Run `git status --short --branch`. If changes already exist, record them and use a separate clean checkout for your work. Never reset or stash another person's work.
2. From a clean checkout create a focused branch with `git switch -c frontend/cylus-public-design main`. Use separate topics for independent designs. Keep payment and operational changes off the design branch.
3. Use the provided dependency installation. If it is missing, request a prepared workspace. For local visual preview, run `npm run dev -- --host 127.0.0.1` in a workspace with no live credentials. Vite proxies /api to the demo Functions emulator on port 15001. Firebase Auth uses port 19099 only when explicitly configured for emulation. Do not sign into staff tools or exercise API actions before the owner confirms a fully isolated environment. Do not start a real checkout.
4. Develop static views using synthetic props and local artwork. Preview public sections at narrow and wide widths, with keyboard navigation and reduced motion. Check focus, contrast, overflow, disabled actions and visible loading, error and recovery states. Never put real participant details, health notes, tickets, QR payloads or tokens in fixtures, logs or screenshots.
5. Run `node --test src/*.test.js` and `npm run build`. The root `npm test` also runs backend tests. Leave full integration testing to the owner. Do not commit `dist/`, caches or logs. If tests fail, report the exact command and sanitized error without changing the tests.
6. Stage only reviewed paths by name. Review the diff below before committing and again before handoff. Use small local commits, for example `style: refine the mobile program layout`. Provide a PR-ready summary of pages, screenshots with synthetic data, changed paths, tests, owner approvals and gaps. Leave publishing, merging and release to the owner.

## Preserve the existing contracts

Use [the full API reference](../documentation/BACKEND_API_HANDOVER.md) for all fields, status codes and staff endpoints, [payment lifecycle](../documentation/PAYMENT_LIFECYCLE.md) for recovery, [the stabilization report](../documentation/BACKEND_STABILIZATION_REPORT.md) for known limits and [release checks](../documentation/RELEASE_CHECKLIST.md) for owner actions. Those documents describe integration work. They do not grant permission to implement protected changes during this assignment.

Participant operations use JSON POST requests through `src/registrationApi.js`. The normal wire format is `{data}` or `{error:{code,message,details?}}`. The client unwraps data and throws a RegistrationApiError. Completion returns its raw object. The first five operations below require `X-Registration-Token`.

| Path | Existing request and response behavior |
|---|---|
| `/api/registrations` | Validated participant fields from `buildRegistrationSubmission`. No authoritative amount, status or capacity fields. HTTP 201 returns registrationId, registrationStatus, paymentStatus, workshopId, pricing, seatReservationExpiresAt, paymentReconciliationRequired and optional checkout. |
| `/api/registrations/status` | Optional registrationId with the existing token. Recovers the reservation when the original response was lost. |
| `/api/registrations/retry` | registrationId with the same token. Returns the reservation or a recovered confirmation. Preserve retry eligibility and expiry checks. |
| `/api/payments/verify` | registrationId plus razorpayOrderId, razorpayPaymentId and razorpaySignature mapped from Checkout's snake_case response. Returns registrationId, financial and registration statuses, idempotent, ticketIssued and confirmationEmailStatus. |
| `/api/registrations/ticket` | registrationId. Returns ticketId, ticketPayload, issuedAt and the participant projection. |
| `/api/tickets/view` | Only ticketViewToken in the body. Same ticket projection. Keep the emailed fragment handling in `src/TicketPage.jsx`. |
| `/api/complete-registration` | registrationId, gender, foodPreference, healthSafetyConcern, conditional healthSafetyNote and termsAccepted true. Requires `X-Registration-Token` or `X-Ticket-View-Token`. Inspect `{success,code?,fields?}` even on HTTP 200. Write once. |

- Preserve the independent random recovery token saved before submission in session storage under `vyora26.registration.recovery`. Matching personal details do not prove ownership. Ticket links use `/ticket#ticket=…`, remove the fragment and use `vyora26.ticket.view`. These credentials and the QR payload have different purposes.
- Checkout uses the server's keyId, orderId, amount in paise, currency, name, description and prefill. Display pricing is in rupees. Preserve the callback, modal dismissal and retry handling in `src/razorpayCheckout.js`. The browser never signs or confirms a payment and must never call `/api/webhooks/razorpay`.
- Keep PAYMENT_PENDING, EXPIRED, CONFIRMED and payment status separate. A successful callback or PAID alone does not prove a seat. Confirmation requires server-confirmed CONFIRMED and PAID. Keep review warnings visible. Treat PAYMENT_REQUIRES_RECONCILIATION as an organizer issue. Network failures, verification errors and delayed email do not justify another charge. Preserve rate limits, busy guards, retry controls and service-paused states.
- Staff access uses Firebase Auth and `Authorization: Bearer <ID token>` through `src/adminApi.js`, with a single refresh on 401. Preserve active ADMIN and COORDINATOR boundaries. GET `/api/admin/me` supplies name, email and role. GET `/api/admin/registrations` returns registrations with optional cursor paging. CSV is a blob. POST `/api/admin/registrations/:registrationId/reconcile-payment` is ADMIN-only. Never change staff permissions, polling, scan gates, request IDs or service calls for a redesign.

## Report a missing capability

Stop only the affected integration. Keep the current behavior and continue independent visuals. Provide the following in the handoff or a draft issue for the backend owner. Do not send private data or build a parallel implementation.

- **Screen and path** — component, route and intended user action.
- **Current contract** — method, endpoint, available fields, role and sanitized observed result.
- **Gap and impact** — what cannot be displayed or completed and why existing fields are insufficient.
- **Requested decision** — smallest additional capability or explicit permission needed, affected paths and an example using invented values.
- **Acceptance check** — expected success, failure and authorization behavior. Record the owner decision and any separate follow-up.

For example, report that completion submits a valid body without an ownership header. Ask the owner to decide how to source the credential and handle missing sessions. Keep the form and API client unchanged until the owner assigns that work separately.

## Review the diff

Run from the repository root in Bash or Zsh. Use the agreed local base ref if it differs from main. The following conservative check excludes only established free visual paths. It intentionally flags mixed JSX, sensitive stylesheets and new files for review. It disables rename detection so moving a protected file into an allowed location still shows the deletion.

```sh
base=$(git merge-base main HEAD) || exit 1
review_cylus_paths() {
  git diff --no-renames --name-status "$@" -- . \
    ':(exclude)src/field.css' ':(exclude)src/people.css' \
    ':(exclude)src/program.css' ':(exclude)src/tracks.css' \
    ':(exclude)src/FieldPage.jsx' ':(exclude)src/PeoplePage.jsx' \
    ':(exclude)src/ProgramPage.jsx' \
    ':(exclude)assets/hero-vjec-desktop.png' ':(exclude)assets/hero-vjec-mobile.png' \
    ':(exclude)assets/palakkayam-desktop.png' ':(exclude)assets/palakkayam-mobile.png' \
    ':(exclude)assets/egister-vjec-landscape-strip.png' \
    ':(exclude)assets/program-journey-strip.png' ':(exclude)assets/tracks-landscape-strip.png' \
    ':(exclude)assets/vyora-adventurer-seated.png' ':(exclude)assets/vyora-adventurer-standing.png'
}
review_cylus_paths "$base" HEAD
review_cylus_paths --cached
review_cylus_paths
git ls-files --others --exclude-standard
git status --short --branch
git diff --check "$base" HEAD
git diff --cached --check
git diff --check
```

The first three calls show committed, staged and unstaged changes separately. The next command lists non-ignored untracked files, which Git diff ordinarily omits. Never force-add ignored files during frontend work. If the base is unavailable, stop and ask for the agreed revision.

Review the complete patches with `git diff "$base" HEAD`, `git diff --cached` and `git diff`. Inspect new files individually. Any C or D path, unclassified change or behavior edit in B blocks handoff without explicit owner review. For B, explain each visual-only change. Check additions to A for new side effects, hidden controls and altered facts too. Path checks cannot enforce behavior or replace human review. Report unexpected changes and preserve unrelated work.
