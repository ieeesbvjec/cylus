import { randomUUID } from 'node:crypto';
import { Timestamp } from 'firebase-admin/firestore';
import { AppError } from '../errors.js';
import { isPaidConfirmed } from './ticket.js';

const minute = 60_000;
const terminal = new Set(['AMBIGUOUS_PAYMENT', 'PAYMENT_ALREADY_USED', 'PAYMENT_AMOUNT_MISMATCH',
  'NOT_ELIGIBLE_FOR_RECONCILIATION', 'PAYMENT_REQUIRES_RECONCILIATION']);
const success = new Set(['CONFIRMED', 'ALREADY_CONFIRMED']);

export function createRecoveryService({ db, checkoutService, manualReconciliationService,
  ticketService, confirmationEmailService, enabled = () => true, clock = Date.now, logger = console }) {
  async function payment(ref, data) {
    if (!data.razorpayOrderId) {
      data = await checkoutService.recoverOrder(ref, data);
      if (!data) return 'ORDER_UNRESOLVED';
    }
    const result = await manualReconciliationService.reconcileScheduled(ref, data);
    return result.reason || result.outcome;
  }

  async function fulfill(ref, data) {
    if (!isPaidConfirmed(data) || data.cancelledAt) return 'INELIGIBLE';
    if (!data.ticketIssued && !enabled('ISSUE_TICKETS')) return 'PAUSED';
    const issued = data.ticketIssued ? await ticketService.existingForRegistrationRef(ref)
      : await ticketService.issueForRegistrationRef(ref);
    if (!enabled('DELIVER_EMAIL')) return 'PAUSED';
    return (await confirmationEmailService.sendForRegistrationRef(ref, issued, { allowRetry: true })).outcome;
  }

  async function processDue(ref, kind, work) {
    const due = kind + 'At';
    const lease = kind + 'Lease';
    const attempts = kind + 'Attempts';
    const owner = randomUUID();
    const data = await db.runTransaction(async tx => {
      const current = (await tx.get(ref)).data();
      if (!(current?.[due]?.toMillis() <= clock())) return null;
      // Moving the indexed deadline also makes an interrupted claim recoverable.
      tx.update(ref, { [lease]: owner, [due]: Timestamp.fromMillis(clock() + 6 * minute) });
      return current;
    });
    if (!data) return;
    let outcome;
    try {
      outcome = await work(ref, data);
    } catch (error) {
      outcome = error instanceof AppError ? error.code : 'RETRYABLE_ERROR';
    }
    await db.runTransaction(async tx => {
      const current = (await tx.get(ref)).data();
      if (current?.[lease] !== owner) return;
      // A concurrent confirmation supersedes a stale pending observation.
      if (kind === 'reconcile' && !success.has(outcome) && !isPaidConfirmed(data) && isPaidConfirmed(current)) {
        tx.update(ref, { reconcileLease: null, reconcileAt: Timestamp.fromMillis(clock() + 2 * minute) });
        return;
      }
      const count = (data[attempts] || 0) + (['PAUSED', 'IN_PROGRESS'].includes(outcome) ? 0 : 1);
      const now = clock();
      const patch = { [lease]: null, [attempts]: count, [due]: null };
      const retry = () => {
        patch[due] = Timestamp.fromMillis(now + minute * Math.min(360, 2 ** Math.min(count, 9)));
      };
      if (kind === 'reconcile') {
        patch.reconciliationCheckedAt = Timestamp.fromMillis(now);
        patch.reconciliationOutcome = outcome;
        if (success.has(outcome)) {
          patch.processedEvents = [...(current.processedEvents || []),
            ...(current.captureEvents || []).map(event => event.eventId)].slice(-30);
          patch.captureEvents = [];
        } else if (terminal.has(outcome) || count >= 20) {
          // Empty expired orders age out. Anything uncertain stays visible for staff.
          if (outcome !== 'NO_CAPTURED_PAYMENT' || current.captureEvents?.length || current.paymentStatus === 'PAID') {
            patch.paymentReconciliationRequired = true;
          }
        } else {
          retry();
        }
      } else {
        patch.fulfillmentOutcome = outcome;
        if (!['SENT', 'RETRY_LIMIT_REACHED', 'INELIGIBLE', 'REVIEW_REQUIRED'].includes(outcome)) {
          if (count < 6) retry();
          else patch.fulfillmentOutcome = 'REVIEW_REQUIRED';
        }
      }
      tx.update(ref, patch);
    });
  }

  async function sweep(kind, work) {
    const field = kind + 'At';
    const docs = await db.collection('registrations').where(field, '<=', Timestamp.fromMillis(clock()))
      .orderBy(field).limit(20).get();
    // Bound provider concurrency and isolate failures between registrations.
    for (let i = 0; i < docs.size; i += 4) {
      const results = await Promise.allSettled(docs.docs.slice(i, i + 4).map(doc => processDue(doc.ref, kind, work)));
      if (results.some(result => result.status === 'rejected')) {
        logger.error('Recovery storage failure', { kind });
      }
    }
  }

  return async function recover() {
    if (enabled('PAYMENT_RECOVERY')) await sweep('reconcile', payment);
    if (enabled('ISSUE_TICKETS') || enabled('DELIVER_EMAIL')) await sweep('fulfillment', fulfill);
  };
}
