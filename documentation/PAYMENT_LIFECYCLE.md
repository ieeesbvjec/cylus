# CYLUS payment lifecycle

## Reservation and order

1. A participant supplies an independent random token. The service stores its hash. Exact personal details alone cannot authorize reuse. Active locks on normalized email and phone, event capacity, first-year capacity, workshop availability, server pricing and the open flag are checked in the registration transaction. A matching authorized reservation may be renewed under the existing rules.
2. Checkout claims CREATING with an attempt UUID, a timestamp and registrationId as the immutable receipt. Amount is the stored total multiplied by 100, in INR. The transaction schedules a check two minutes out before contacting Razorpay. Success stores READY and the validated remote identifiers. New submissions recheck closure before creating an order and before returning one.
3. For two minutes after a CREATING or FAILED timestamp, another participant request receives PAYMENT_ORDER_IN_PROGRESS. On stale takeover, a transaction changes the owner. The owner looks up the receipt before creating anything. A failed or ambiguous lookup blocks creation. A successful empty lookup permits the same receipt to be retried on an authorized active reservation. The [Razorpay order contract](https://razorpay.com/docs/api/orders/create/) requires unique receipts. Confirm this behavior on the chosen account in test mode. Scheduled recovery only looks up and associates orders. It never creates one. A crash before claiming an order leaves a normal expiring reservation that its owner can retry.
4. An authenticated frontend callback verifies the order/payment HMAC and fetches the payment, order and order payments. A browser can close at any stage. A successful callback may attempt immediate fulfillment after the financial transaction. A failure cannot undo that transaction.

## Provider events and independent discovery

The HTTP handler uses the [Firebase wire buffer](https://firebase.google.com/docs/reference/functions/firebase-functions.https.request) or the standalone Express raw buffer. The service checks HMAC length and uses timingSafeEqual before parsing those bytes. See [Razorpay webhook validation and ordering](https://razorpay.com/docs/webhooks/validate-test/). A captured event must map to exactly one local order. An unknown order gets a non-success response, including a possible race before association. The scheduled receipt lookup and subsequent provider retry can close that gap. Use an isolated webhook subscription.

For payment.captured and order.paid, the transaction appends event and optional payment IDs, wakes reconciliation and invalidates any older scheduler lease. Duplicate IDs already pending or recently processed are acknowledged without new work. More than 30 pending events returns 503. A successful response means durable acceptance, not a seat. No provider fetch, ticket generation or mail send runs after responding. A signed payment.failed writes attempt evidence synchronously. Existing records retain their state, owner, verification timestamp and review flag.

The Gen 2 recoverRegistrations function runs every two minutes. It uses separate indexed due-date queries for payments and fulfillment, at most 20 registrations each, groups of four. An owner UUID and a six-minute future deadline are claimed transactionally. A stale finisher cannot clear a newer owner. Work can resume after a crash. A storage error during claim leaves the original deadline, and an error during finalization leaves a recoverable lease. The independent one-minute expiration sweep also wakes reconciliation for released orders and claims.

Each payment check fetches the order, payment list and any saved or webhook-reported payment IDs. It reuses manual-reconciliation.js, including its reallocation transaction, without fabricating an administrator identity. The existing direct callback transaction and retry path share assertRemotePayment. Checks include order and payment identity, ownership, receipt, authoritative paise total, INR, captured status and flag, paid order, current eligibility and existing allocation. ADMIN reconciliation records the actor and outcome. A STARTED entry without a final outcome needs investigation.

## State transitions

| Observation | Durable result and next action |
|---|---|
| No attempt or only failures | Registration remains pending or expired. FAILED belongs to an individual payment. Retry discovery. A paid order without matching evidence is treated as uncertain. |
| Authorized only | PAYMENT_NOT_CAPTURED. Recheck, withhold checkout while known pending capture. No automatic capture. |
| Valid capture and seat held | Payment document keyed by provider ID becomes CAPTURED. Registration becomes PAID and CONFIRMED in the same transaction. Counters stay unchanged. |
| Expiration wins | Expiration decrements occupied counters once and removes only locks owned by that document. Direct late verification records PAID, EXPIRED and review required, with a due check. Scheduled or manual recovery reclaims capacity only after rechecking every counter, workshop activity and lock ownership transactionally. |
| Cannot allocate | Preserve captured payment, PAID and EXPIRED. Record EVENT_FULL, FIRST_YEAR_FULL, WORKSHOP_FULL, WORKSHOP_UNAVAILABLE or DUPLICATE_REGISTRATION. No ticket. Recheck within budget and escalate to staff. |
| Amount, currency or receipt mismatch | No confirmation. Record owned capture evidence and review reason. PAID may record money received despite a mismatch. A foreign payment must never be attached. |
| Multiple captures or another payment for a confirmed registration | Preserve existing confirmation and primary payment. Record separate owned attempts and a sticky multipleCaptures flag. AMBIGUOUS_PAYMENT or ADDITIONAL_PAYMENT requires financial investigation. No automatic selection or refund. |
| Timeout, interrupted checkout, transaction abort | Retain uncertainty. Retry on the due schedule. A participant may inspect status. |
| Repeat success or older failure | Existing payment ownership, confirmation, active ticket and allocation are retained. |

Retry delay is 2 to the attempt number in minutes, capped at 360 minutes. Payment checks stop after 20 counted attempts or a terminal conflict. Uncertain outcomes are flagged. Empty unpaid orders stop polling. A new capture event wakes the order again. A late payment after the polling window with no webhook needs manual provider comparison. Compare the full provider ledger before closing the event. No software here issues refunds.

## Fulfillment

Confirmation, manual ticket creation and transfer atomically schedule fulfillment. The ticket service uses one document per registration and stable credentials, rotated by transfer. Completion is separate from payment. Existing confirmed participants can also request their ticket directly. A scheduled worker can repair missing issuance, recover pending delivery and reclaim an expired two-minute SENDING lease.

The existing provider key is stable per registration and credential version. Up to three sends are allowed per version. Six counted worker attempts bound other fulfillment failures. PAUSED and IN_PROGRESS do not consume worker attempts. Replays stop for review after 23 hours from the initial attempt, inside [Resend's 24-hour idempotency period](https://resend.com/docs/dashboard/emails/idempotency-keys). A deliberate admin resend uses a separate request UUID. Inspect provider acceptance first, especially after timeouts. An acknowledgment of provider acceptance does not establish inbox delivery.

## Additive data and indexes

- registrations gains reconcileAt, reconcileLease, reconcileAttempts, reconciliationOutcome, reconciliationCheckedAt, captureEvents[{eventId,paymentId}], processedEvents (last 30 IDs), multipleCaptures, fulfillmentAt, fulfillmentLease, fulfillmentAttempts, fulfillmentOutcome and confirmationEmail.firstAttemptAt. Due values are Firestore timestamps or null. A lease uses the due field as its expiration. Fields can be absent before first use.
- Existing payments retain sources, webhookEventIds, reconciliationRequired, reconciliationReason and verifiedAt. Scheduled source is SCHEDULED. Existing auditLogs gains PAYMENT_RECONCILIATION records. participantLimits uses hashed document keys with count and expiresAt. completionRateLimits is retained.
- Default single-field indexes support the two independent timestamp scans, registrationId pagination, order/payment lookups and filtered attendance reads. Keep the existing registrationStatus, capacityReleased, seatReservationExpiresAt composite. Client rules still deny all. Configure TTL on limiter expiresAt for cleanup if desired. Logical expiration works independently.
- Target an empty CYLUS project. There is no historical import or global scan. Records written by older software without due fields are not automatically discovered until a scheduling write occurs. Plan explicit review before using any nonempty environment.
