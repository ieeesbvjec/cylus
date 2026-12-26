import { Timestamp } from 'firebase-admin/firestore';
import { AppError } from '../errors.js';
import {
  COLLECTIONS,
  PAYMENT_STATUS,
  REGISTRATION_STATUS,
} from '../config/constants.js';
import { getAuthorizedRegistration } from './registration-access.js';
import { verifyCheckoutSignature } from './signatures.js';

const CURRENCY = 'INR';

export function asTimestamp(now) {
  return Timestamp.fromMillis(typeof now === 'number' ? now : now.getTime());
}

function requiredString(value, field) {
  if (typeof value !== 'string' || value.length < 3 || value.length > 200) {
    throw new AppError('PAYMENT_VERIFICATION_FAILED', `A valid ${field} is required.`, 400);
  }
  return value;
}

export function mergeUnique(values = [], value) {
  return value && !values.includes(value) ? [...values, value] : values;
}

export function paymentDocument(payment, registrationDocId, registration, source, eventId, now, reconciliationRequired) {
  return {
    registrationDocId,
    registrationId: registration.registrationId,
    razorpayOrderId: payment.order_id,
    razorpayPaymentId: payment.id,
    amount: payment.amount,
    currency: payment.currency,
    status: payment.status.toUpperCase(),
    sources: [source],
    webhookEventIds: eventId ? [eventId] : [],
    reconciliationRequired,
    reconciliationReason: null,
    createdAt: now,
    verifiedAt: payment.status === 'captured' ? now : null,
    updatedAt: now,
  };
}

export function assertRemotePayment(registration, payment, order) {
  if (!/^[a-zA-Z0-9_-]{3,100}$/.test(payment.id || '') || !registration.razorpayOrderId
    || payment.order_id !== registration.razorpayOrderId || order.id !== registration.razorpayOrderId) {
    throw new AppError('PAYMENT_VERIFICATION_FAILED', 'The payment does not belong to this registration.', 409);
  }
  if (!Number.isSafeInteger(registration.totalFee) || registration.totalFee <= 0
    || registration.totalFee * 100 !== registration.razorpayOrderAmount || registration.razorpayOrderCurrency !== CURRENCY
    || payment.amount !== registration.razorpayOrderAmount || order.amount !== registration.razorpayOrderAmount) {
    throw new AppError('PAYMENT_AMOUNT_MISMATCH', 'The paid amount does not match the registration amount.', 409);
  }
  if (payment.currency !== CURRENCY || order.currency !== CURRENCY) {
    throw new AppError('PAYMENT_AMOUNT_MISMATCH', 'The payment currency does not match the registration currency.', 409);
  }
  if (payment.status !== 'captured' || payment.captured !== true || order.status !== 'paid') {
    throw new AppError('PAYMENT_VERIFICATION_FAILED', 'The payment has not been captured successfully.', 409);
  }
  if (order.receipt !== registration.registrationId) {
    throw new AppError('PAYMENT_VERIFICATION_FAILED', 'The payment order association is invalid.', 409);
  }
}

export function createPaymentService({
  db,
  razorpay,
  getKeySecret,
  ticketService = null,
  confirmationEmailService = null,
  clock = () => Date.now(),
  logger = console,
}) {
  async function recordExceptionalPayment(ref, registration, payment, source, eventId, reason) {
    const paymentRef = db.collection(COLLECTIONS.payments).doc(payment.id);
    const result = await db.runTransaction(async (transaction) => {
      const [registrationSnapshot, existingPaymentSnapshot] = await transaction.getAll(ref, paymentRef);
      if (!registrationSnapshot.exists) {
        throw new AppError('REGISTRATION_NOT_FOUND', 'The registration could not be found.', 404);
      }
      const current = registrationSnapshot.data();
      const now = asTimestamp(clock());
      const existing = existingPaymentSnapshot.data();
      if (existing && (existing.registrationId !== current.registrationId || existing.registrationDocId !== ref.id)) {
        throw new AppError('PAYMENT_REQUIRES_RECONCILIATION', 'This payment requires organizer reconciliation.', 409);
      }
      if (current.razorpayOrderId !== payment.order_id || (existing && existing.razorpayOrderId !== payment.order_id)) {
        throw new AppError('PAYMENT_VERIFICATION_FAILED', 'Payment association changed.', 409);
      }
      const paymentData = existing ?? paymentDocument(payment, ref.id, current, source, eventId, now, true);
      transaction.set(paymentRef, {
        ...paymentData,
        sources: mergeUnique(paymentData.sources, source),
        webhookEventIds: mergeUnique(paymentData.webhookEventIds, eventId),
        status: payment.status.toUpperCase(),
        reconciliationRequired: true,
        reconciliationReason: reason,
        verifiedAt: paymentData.verifiedAt || now,
        updatedAt: now,
      }, { merge: true });
      const registrationUpdate = {
        ...(source === 'SCHEDULED' ? {} : { reconcileAt: now, reconcileLease: null }),
        reconciliationOutcome: reason,
        ...(reason === 'AMBIGUOUS_PAYMENT' ? { multipleCaptures: true } : {}),
        paymentReconciliationRequired: true,
        updatedAt: now,
      };
      if (
        payment.status === 'captured' && payment.captured === true && reason !== 'AMBIGUOUS_PAYMENT'
        && (!current.razorpayPaymentId || current.razorpayPaymentId === payment.id)
        && current.registrationStatus !== REGISTRATION_STATUS.confirmed
      ) {
        registrationUpdate.paymentStatus = PAYMENT_STATUS.paid;
        registrationUpdate.razorpayPaymentId = payment.id;
        registrationUpdate.paymentCompletedAt = current.paymentCompletedAt || now;
      }
      transaction.update(ref, registrationUpdate);
      return { outcome: 'RECONCILIATION_REQUIRED', registrationStatus: current.registrationStatus };
    });
    return result;
  }

  async function confirmFetchedPayment(ref, payment, order, { source, eventId = null }) {
    const registrationSnapshot = await ref.get();
    if (!registrationSnapshot.exists) {
      throw new AppError('REGISTRATION_NOT_FOUND', 'The registration could not be found.', 404);
    }
    const registration = registrationSnapshot.data();
    try {
      assertRemotePayment(registration, payment, order);
    } catch (error) {
      if (payment.order_id === registration.razorpayOrderId && payment.status === 'captured' && ['PAYMENT_AMOUNT_MISMATCH', 'PAYMENT_VERIFICATION_FAILED'].includes(error.code)) {
        await recordExceptionalPayment(ref, registration, payment, source, eventId, error.code);
      }
      throw error;
    }

    const paymentRef = db.collection(COLLECTIONS.payments).doc(payment.id);
    const result = await db.runTransaction(async (transaction) => {
      const [currentSnapshot, existingPaymentSnapshot] = await transaction.getAll(ref, paymentRef);
      if (!currentSnapshot.exists) {
        throw new AppError('REGISTRATION_NOT_FOUND', 'The registration could not be found.', 404);
      }
      const current = currentSnapshot.data();
      assertRemotePayment(current, payment, order);
      if (current.cancelledAt || current.multipleCaptures
        || !['PAYMENT_PENDING', 'CONFIRMED', 'EXPIRED'].includes(current.registrationStatus)
        || (current.registrationStatus === 'EXPIRED') !== current.capacityReleased) {
        throw new AppError('PAYMENT_REQUIRES_RECONCILIATION', 'Organizer review required.', 409);
      }
      const existingPayment = existingPaymentSnapshot.data();
      if (!existingPayment) {
        const owners = await transaction.get(db.collection(COLLECTIONS.registrations)
          .where('razorpayPaymentId', '==', payment.id).limit(2));
        if (owners.docs.some(doc => doc.id !== ref.id)) {
          throw new AppError('PAYMENT_REQUIRES_RECONCILIATION', 'Payment ownership conflict.', 409);
        }
      }
      if (existingPayment && (existingPayment.registrationId !== current.registrationId
        || existingPayment.razorpayPaymentId !== payment.id || existingPayment.registrationDocId !== ref.id || existingPayment.razorpayOrderId !== payment.order_id
        || existingPayment.amount !== payment.amount || existingPayment.currency !== payment.currency)) {
        throw new AppError('PAYMENT_REQUIRES_RECONCILIATION', 'This payment requires organizer reconciliation.', 409);
      }
      const now = asTimestamp(clock());
      const basePayment = existingPayment
        ?? paymentDocument(payment, ref.id, current, source, eventId, now, false);
      const paymentUpdate = {
        ...basePayment,
        verifiedAt: basePayment.verifiedAt || now,
        sources: mergeUnique(basePayment.sources, source),
        webhookEventIds: mergeUnique(basePayment.webhookEventIds, eventId),
        status: payment.status.toUpperCase(),
        updatedAt: now,
      };

      if (current.razorpayPaymentId && current.razorpayPaymentId !== payment.id) {
        paymentUpdate.reconciliationRequired = true;
        paymentUpdate.reconciliationReason = 'ADDITIONAL_PAYMENT';
        transaction.set(paymentRef, paymentUpdate, { merge: true });
        transaction.update(ref, { multipleCaptures: true, reconciliationOutcome: 'ADDITIONAL_PAYMENT', paymentReconciliationRequired: true, updatedAt: now });
        return { outcome: 'RECONCILIATION_REQUIRED', registrationStatus: current.registrationStatus };
      }
      if (current.registrationStatus === REGISTRATION_STATUS.confirmed) {
        if (current.paymentStatus !== 'PAID' || current.razorpayPaymentId !== payment.id) {
          throw new AppError('PAYMENT_REQUIRES_RECONCILIATION', 'Payment ownership conflict.', 409);
        }
        transaction.set(paymentRef, paymentUpdate, { merge: true });
        return { outcome: 'CONFIRMED', registrationStatus: current.registrationStatus, idempotent: true };
      }

      if (
        current.registrationStatus !== REGISTRATION_STATUS.paymentPending
        || current.capacityReleased === true
      ) {
        paymentUpdate.reconciliationRequired = true;
        paymentUpdate.reconciliationReason = 'RESERVATION_EXPIRED';
        transaction.set(paymentRef, paymentUpdate, { merge: true });
        transaction.update(ref, {
          paymentStatus: PAYMENT_STATUS.paid,
          razorpayPaymentId: payment.id,
          reconcileAt: now, reconcileLease: null, reconciliationOutcome: 'RESERVATION_EXPIRED',
          paymentCompletedAt: current.paymentCompletedAt || now,
          paymentReconciliationRequired: true,
          updatedAt: now,
        });
        return { outcome: 'RECONCILIATION_REQUIRED', registrationStatus: current.registrationStatus };
      }

      paymentUpdate.reconciliationRequired = false;
      paymentUpdate.reconciliationReason = null;
      // Expiration and confirmation both update this document transactionally.
      // Whichever commits first wins; confirmation never increments capacity.
      transaction.set(paymentRef, paymentUpdate, { merge: true });
      transaction.update(ref, {
        paymentStatus: PAYMENT_STATUS.paid,
        registrationStatus: REGISTRATION_STATUS.confirmed,
        razorpayPaymentId: payment.id,
        paymentCompletedAt: now,
        confirmedAt: now,
        fulfillmentAt: now,
        paymentReconciliationRequired: false,
        updatedAt: now,
      });
      return { outcome: 'CONFIRMED', registrationStatus: REGISTRATION_STATUS.confirmed, idempotent: false };
    });
    if (result.outcome === 'CONFIRMED' && ticketService) {
      let issued;
      try {
        issued = await ticketService.issueForRegistrationRef(ref);
        result.ticketIssued = Boolean(issued.ticket);
      } catch (error) {
        // Payment truth is already committed. Ticket issuance is independently retryable.
        logger.error('Ticket issuance after payment confirmation failed.', {
          registrationId: registration.registrationId,
          operation: 'issue_ticket',
          result: 'failed',
          code: error?.code || 'INTERNAL_ERROR',
        });
        result.ticketIssued = false;
      }
      if (issued?.ticket && confirmationEmailService) {
        try {
          const email = await confirmationEmailService.sendForRegistrationRef(ref, issued);
          result.confirmationEmailStatus = email.outcome;
        } catch (error) {
          // Email is secondary and cannot change payment or ticket truth.
          logger.error('Confirmation email orchestration failed.', {
            registrationId: registration.registrationId,
            operation: 'send_confirmation_email',
            result: 'failed',
            code: error?.code || 'INTERNAL_ERROR',
          });
          result.confirmationEmailStatus = 'FAILED';
        }
      }
    }
    return result;
  }

  async function fetchAndConfirm(ref, paymentId, context) {
    let payment;
    let order;
    let listed;
    try {
      payment = await razorpay.fetchPayment(paymentId);
      if (payment.id !== paymentId) throw new Error('Unexpected payment id');
      [order, listed] = await Promise.all([
        razorpay.fetchOrder(payment.order_id), razorpay.fetchPaymentsForOrder(payment.order_id),
      ]);
      if (!Array.isArray(listed?.items)) throw new Error('Incomplete order lookup.');
    } catch (error) {
      logger.error('Razorpay payment fetch failed.', {
        registrationId: context.registrationId,
        razorpayPaymentId: paymentId,
        operation: 'verify_payment',
        result: 'failed',
        code: 'RAZORPAY_FETCH_FAILED',
      });
      throw new AppError('PAYMENT_VERIFICATION_FAILED', 'The payment could not be verified.', 502);
    }
    const registration = (await ref.get()).data();
    if (registration?.razorpayOrderId !== payment.order_id) {
      throw new AppError('PAYMENT_VERIFICATION_FAILED', 'Payment belongs to a different order.', 409);
    }
    await rejectMultiple(ref, registration, [...listed.items, payment], context.source);
    return confirmFetchedPayment(ref, payment, order, context);
  }

  async function rejectMultiple(ref, registration, payments, source) {
    const captures = new Map(payments.filter(p => p?.status === 'captured' && p.captured === true
      && p.order_id === registration.razorpayOrderId).map(p => [p.id, p]));
    if (captures.size < 2) return;
    for (const item of captures.values()) {
      await recordExceptionalPayment(ref, registration, item, source, null, 'AMBIGUOUS_PAYMENT');
    }
    throw new AppError('PAYMENT_REQUIRES_RECONCILIATION', 'Multiple captured payments require organizer review.', 409);
  }

  async function findCapturedForRegistrationRef(ref) {
    const snapshot = await ref.get();
    if (!snapshot.exists) {
      throw new AppError('REGISTRATION_NOT_FOUND', 'The registration could not be found.', 404);
    }
    const registration = snapshot.data();
    if (!registration.razorpayOrderId) return { outcome: 'NO_ORDER' };

    let order;
    let collection;
    let storedPayment = null;
    try {
      [order, collection, storedPayment] = await Promise.all([
        razorpay.fetchOrder(registration.razorpayOrderId),
        razorpay.fetchPaymentsForOrder(registration.razorpayOrderId),
        registration.razorpayPaymentId
          ? razorpay.fetchPayment(registration.razorpayPaymentId)
          : Promise.resolve(null),
      ]);
    } catch (error) {
      logger.error('Razorpay retry recovery fetch failed.', {
        registrationId: registration.registrationId,
        operation: 'recover_pending_payment',
        result: 'failed',
        code: error?.code || 'RAZORPAY_FETCH_FAILED',
      });
      throw new AppError('PAYMENT_VERIFICATION_FAILED', 'The previous payment attempt could not be checked safely.', 502);
    }

    const payments = new Map();
    for (const payment of [...(collection?.items || []), ...(storedPayment ? [storedPayment] : [])]) {
      if (payment?.id && payments.get(payment.id)?.status !== 'captured') payments.set(payment.id, payment);
    }
    const captured = [...payments.values()].filter((payment) => (
      payment.status === 'captured' && payment.captured === true
    ));
    await rejectMultiple(ref, registration, captured, 'RETRY_RECOVERY');
    if (captured.length === 0) {
      if (order.status === 'paid' || [...payments.values()].some((payment) => payment.status === 'authorized')) {
        throw new AppError('PAYMENT_REQUIRES_RECONCILIATION', 'The previous payment attempt requires organizer review.', 409);
      }
      return { outcome: 'NO_CAPTURED_PAYMENT', registration, order };
    }
    if (registration.razorpayPaymentId && registration.razorpayPaymentId !== captured[0].id) {
      throw new AppError('PAYMENT_REQUIRES_RECONCILIATION', 'The recorded payment conflicts with Razorpay.', 409);
    }
    try {
      assertRemotePayment(registration, captured[0], order);
    } catch (error) {
      if (captured[0].order_id === registration.razorpayOrderId) {
        await recordExceptionalPayment(ref, registration, captured[0], 'RETRY_RECOVERY', null, error.code);
      }
      throw error;
    }
    return { outcome: 'CAPTURED', registration, payment: captured[0], order };
  }

  async function verifyFromFrontend(input, recoveryTokenHash) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      throw new AppError('PAYMENT_VERIFICATION_FAILED', 'Payment verification data is required.', 400);
    }
    const allowed = new Set(['registrationId', 'razorpayOrderId', 'razorpayPaymentId', 'razorpaySignature']);
    if (Object.keys(input).some((field) => !allowed.has(field))) {
      throw new AppError('PAYMENT_VERIFICATION_FAILED', 'Payment verification data contains unsupported fields.', 400);
    }
    const registrationId = requiredString(input.registrationId, 'registration ID');
    const orderId = requiredString(input.razorpayOrderId, 'order ID');
    const paymentId = requiredString(input.razorpayPaymentId, 'payment ID');
    const signature = requiredString(input.razorpaySignature, 'payment signature');
    const { ref, data: registration } = await getAuthorizedRegistration(db, registrationId, recoveryTokenHash);
    if (registration.razorpayOrderId !== orderId) {
      throw new AppError('PAYMENT_VERIFICATION_FAILED', 'The payment order does not belong to this registration.', 409);
    }
    if (!verifyCheckoutSignature({ orderId: registration.razorpayOrderId, paymentId, signature, secret: getKeySecret() })) {
      throw new AppError('PAYMENT_SIGNATURE_INVALID', 'The payment signature is invalid.', 400);
    }
    const result = await fetchAndConfirm(ref, paymentId, {
      source: 'FRONTEND', registrationId,
    });
    if (result.outcome === 'RECONCILIATION_REQUIRED') {
      throw new AppError('PAYMENT_REQUIRES_RECONCILIATION', 'Payment was received after the seat reservation could be confirmed. Please contact the organizers.', 409);
    }
    return {
      registrationId,
      registrationStatus: REGISTRATION_STATUS.confirmed,
      paymentStatus: PAYMENT_STATUS.paid,
      idempotent: result.idempotent,
      ticketIssued: result.ticketIssued === true,
      confirmationEmailStatus: result.confirmationEmailStatus || null,
    };
  }

  async function findByOrderId(orderId) {
    const snapshot = await db.collection(COLLECTIONS.registrations)
      .where('razorpayOrderId', '==', orderId)
      .limit(2)
      .get();
    if (snapshot.size !== 1) {
      throw new AppError('REGISTRATION_NOT_FOUND', 'The registration could not be found.', 404);
    }
    return { ref: snapshot.docs[0].ref, data: snapshot.docs[0].data() };
  }

  async function processCapturedWebhook({ paymentId, orderId, eventId }) {
    requiredString(paymentId, 'payment ID');
    requiredString(orderId, 'order ID');
    const registration = await findByOrderId(orderId);
    const result = await fetchAndConfirm(registration.ref, paymentId, {
      source: 'WEBHOOK', eventId, registrationId: registration.data.registrationId,
    });
    return result;
  }

  async function enqueueCapture({ paymentId, orderId, eventId }) {
    requiredString(orderId, 'order ID');
    if (paymentId != null && !/^[A-Za-z0-9_-]{3,100}$/.test(requiredString(paymentId, 'payment ID'))) {
      throw new AppError('INVALID_WEBHOOK', 'Invalid payment ID.', 400);
    }
    const { ref } = await findByOrderId(orderId);
    return db.runTransaction(async tx => {
      const current = (await tx.get(ref)).data();
      if (current?.razorpayOrderId !== orderId) throw new AppError('INVALID_WEBHOOK', 'Order changed.', 409);
      if (current.processedEvents?.includes(eventId) || current.captureEvents?.some(item => item.eventId === eventId)) return { outcome: 'DUPLICATE' };
      const events = [...(current.captureEvents || []), { eventId, paymentId: paymentId ?? null }];
      if (events.length > 30) throw new AppError('WEBHOOK_BACKLOG', 'Organizer review required.', 503);
      tx.update(ref, { captureEvents: events, reconcileAt: asTimestamp(clock()), reconcileAttempts: 0,
        reconcileLease: null, reconciliationOutcome: 'CAPTURE_REPORTED' });
      return { outcome: 'QUEUED' };
    });
  }

  async function recordFailedWebhook({ payment, eventId, source = 'WEBHOOK' }) {
    if (!/^[A-Za-z0-9_-]{3,100}$/.test(payment?.id || '') || !payment?.order_id || !Number.isSafeInteger(payment.amount) || !payment.currency) {
      throw new AppError('INVALID_WEBHOOK', 'Missing payment evidence.', 400);
    }
    const registration = await findByOrderId(payment.order_id);
    const paymentRef = db.collection(COLLECTIONS.payments).doc(payment.id);
    await db.runTransaction(async (transaction) => {
      const [existingSnapshot, current] = await transaction.getAll(paymentRef, registration.ref);
      if (current.data()?.razorpayOrderId !== payment.order_id) throw new AppError('INVALID_WEBHOOK', 'Order changed.', 409);
      const now = asTimestamp(clock());
      const existing = existingSnapshot.data();
      if (existing && (existing.registrationDocId !== registration.ref.id || existing.razorpayOrderId !== payment.order_id)) {
        throw new AppError('PAYMENT_REQUIRES_RECONCILIATION', 'Payment ownership conflict.', 409);
      }
      if (existing) {
        if (eventId && !existing.webhookEventIds?.includes(eventId)) {
          transaction.update(paymentRef, { webhookEventIds: mergeUnique(existing.webhookEventIds, eventId) });
        }
        return;
      }
      transaction.set(paymentRef, {
        registrationDocId: registration.ref.id,
        registrationId: registration.data.registrationId,
        razorpayOrderId: payment.order_id,
        razorpayPaymentId: payment.id,
        amount: payment.amount,
        currency: payment.currency,
        status: 'FAILED',
        sources: [source],
        webhookEventIds: mergeUnique(existing?.webhookEventIds ?? [], eventId),
        reconciliationRequired: false,
        reconciliationReason: null,
        createdAt: existing?.createdAt ?? now,
        verifiedAt: null,
        updatedAt: now,
      }, { merge: true });
    });
    return { outcome: 'RECORDED' };
  }

  return {
    enqueueCapture, recordExceptionalPayment,
    verifyFromFrontend,
    processCapturedWebhook,
    recordFailedWebhook,
    confirmFetchedPayment,
    findCapturedForRegistrationRef,
  };
}
