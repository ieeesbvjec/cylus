# CYLUS file ownership

Paths start at the repository root. This register covers the frontend handover from revision `2f1d4d0`. The default for a new or unlisted path is owner review. A file's location under `src/` does not by itself grant edit permission.

## A. Free visual work

The developer may redesign these visual surfaces without backend review, within the approved event brief. Preserve factual content, existing import targets, accessible navigation and reduced-motion support.

| Paths | Scope |
|---|---|
| `src/field.css`, `src/people.css`, `src/program.css`, `src/tracks.css` | Public section layout, typography, color, breakpoints and motion. Scope selectors to the intended section. |
| `src/FieldPage.jsx`, `src/PeoplePage.jsx`, `src/ProgramPage.jsx` | Public display markup, artwork and layout. Keep section IDs, dates, speaker associations, venue information and schedule facts accurate. |
| `assets/hero-vjec-desktop.png`, `assets/hero-vjec-mobile.png`, `assets/palakkayam-desktop.png`, `assets/palakkayam-mobile.png`, `assets/egister-vjec-landscape-strip.png`, `assets/program-journey-strip.png`, `assets/tracks-landscape-strip.png`, `assets/vyora-adventurer-seated.png`, `assets/vyora-adventurer-standing.png` | Decorative public graphics. The spelling of `egister-vjec-landscape-strip.png` is intentional in the existing import. Check all consumers of shared art. |
| New `src/visual/*.jsx`, `src/visual/*.css` and `assets/visual/` raster images | Pure display components and local art. No fetching, SDKs, business decisions, forms, storage or new dependencies. Connect them only through permitted presentation edits. |

## B. Presentation only, inspect every changed hunk

Use existing components and logic. CSS must not conceal errors, obscure consent, make disabled actions appear available, block the scanner or crop a QR code. A change to behavior, data or policy requires prior explicit backend-owner approval.

| Paths | Preserve |
|---|---|
| `index.html`, `src/App.jsx` | Visual shell, title and approved metadata may be restyled. Preserve the root mount, module script, path dispatch, history, section tracking, `.site-header`, accessible navigation, registration closure and staff separation. |
| `src/TracksPage.jsx`, `src/InformationPages.jsx` | Track selection, mobile scroll, motion preferences, policy paths, contact links and approved legal text. |
| `src/RegisterPage.jsx`, `src/RegistrationClosedPage.jsx` | Public prices sourced from options, disabled calls to action, closed message and existing links. |
| `src/RegistrationPage.jsx`, `src/RegistrationControls.jsx` | Form schema, input bindings, focus and errors, validation, field dependencies, fees, double-submit protection, countdown, session recovery, Checkout, verification, retry rules and ticket loading. Preserve the dormant route state. |
| `src/CompleteRegistrationPage.jsx` | Shared validation, health-note conditions, terms acceptance, write-once behavior, busy guard and raw response handling. Credential integration requires a separate owner task. |
| `src/TicketPage.jsx`, `src/ParticipantTicket.jsx` | Fragment removal, session access, loading and error branches, QR generation, scan contrast and quiet zone, downloadable ticket and retry handlers. |
| `src/styles.css`, `src/information-pages.css`, `src/register.css`, `src/registration.css`, `src/complete-registration.css`, `src/admin.css`, `src/manual-ticket.css` | Appearance only. Global styles affect multiple workflows. Preserve visibility, focus, hit targets, status distinctions and the Bungee and IBM Plex Mono faces used by ticket image rendering. |
| `assets/speakers/aleena-k-shibu.jpeg`, `assets/speakers/muhammed-kasim-s.jpeg`, `assets/speakers/santhi-thilagam.jpeg` | Crop or optimize approved portraits without changing speaker identity or attribution. |

## C. Inspect nonsecret source only

Do not change the following files in a frontend PR. Do not replace them through new files, aliases, mock endpoints, hidden controls or duplicate implementations. Use CSS for staff presentation.

| Responsibility | Protected frontend paths |
|---|---|
| Startup, redirects and navigation | `src/main.jsx`, `src/siteNavigation.js` |
| Participant API, tokens, Razorpay SDK and callback handling | `src/registrationApi.js`, `src/razorpayCheckout.js` |
| Registration switches, payment phases, option IDs, pricing display inputs, validation and submission | `src/registrationAvailability.js`, `src/registrationFlow.js`, `src/registrationOptions.js`, `src/registrationValidation.js` |
| Firebase Auth, staff sessions, API transport, permissions, reporting and filters | `src/firebaseClient.js`, `src/adminAuth.js`, `src/adminApi.js`, `src/adminData.js`, `src/AdminPage.jsx` |
| QR credentials and exported ticket rendering | `src/ticketQr.js`, `src/ticketImage.js`, `src/fonts/` |
| Staff financial actions, ticket edits, transfer, manual issuance and resend | `src/EditTicketView.jsx`, `src/TransferTicketView.jsx`, `src/ManualTicketView.jsx`, `src/TicketEmailResenderView.jsx` |
| Attendance, contact details, exports, scanning and duplicate suppression | `src/attendanceConfig.js`, `src/attendanceCsv.js`, `src/checkinUi.js`, `src/participantContact.js`, `src/CheckInView.jsx`, `src/ManualCheckin.jsx`, `src/QrScanner.jsx`, `src/ParticipantSearch.jsx`, `src/PendingParticipant.jsx` |
| Regression expectations | All `src/*.test.js`, including registration availability, flow, validation, completion, Checkout, ticket, admin and attendance tests. |

## D. Backend owner approval required

These areas are outside the frontend assignment. The backend owner must explicitly authorize any exception by path and scope before work starts. Keep such work in a separate branch and PR. Never grant yourself an exception by editing these instructions.

- **Backend** — all of `functions/`, including `functions/src/app.js`, `functions/src/index.js`, `functions/src/firebase.js`, `functions/src/errors.js`, `functions/src/config/`, `functions/src/middleware/`, `functions/src/routes/`, `functions/src/services/`, `functions/src/utils/`, `functions/src/validation/`, `functions/scripts/`, `functions/test/`, `functions/package.json` and `functions/package-lock.json`.
- **Shared contracts** — `functions/shared/completion.js`, `functions/shared/csv-fields.js` and `functions/shared/report-filters.js` remain backend-owned even when imported by React.
- **Infrastructure** — `.firebaserc`, `firebase.json`, `firestore.rules`, `firestore.indexes.json`, `.firebase/`, `vite.config.js`, `package.json`, `package-lock.json`, `.gitignore`, `.env.example`, `functions/.env.example` and `functions/.secret.local.example`. This includes emulator ports, proxy targets, Hosting rewrites, runtime versions and build scripts.
- **Instructions and reference material** — `AGENTS.md`, `functions/AGENTS.md`, `src/AGENTS.md`, `docs/`, `documentation/` and any new CI, workflow or ownership configuration.
- **Never use as design inputs** — real environment or secret files, credentials, private logs, production data and participant exports. Leave `node_modules/`, `functions/node_modules/`, build output and caches alone. Never stage generated or sensitive files.

See [the handover](FRONTEND_DEVELOPER_HANDOVER.md#review-the-diff) for the review commands and exception process.
