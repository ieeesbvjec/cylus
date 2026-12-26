import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { AppError } from '../../src/errors.js';
import { createWebhookService } from '../../src/services/webhook.js';

const token = 'a'.repeat(43);

function services(overrides = {}) {
  return {
    checkoutService: {
      start: async () => ({
        registrationId: 'VYR26-ABCDEFGHIJKLMNOPQRST',
        registrationStatus: 'PAYMENT_PENDING',
        paymentStatus: 'PENDING',
        workshopId: 'github-ai',
        pricing: { baseFee: 399, stayFee: 0, totalFee: 399 },
        seatReservationExpiresAt: '2027-01-15T08:00:00.000Z',
        checkout: { keyId: 'rzp_test_public', orderId: 'order_test', amount: 39900, currency: 'INR' },
      }),
      retry: async () => ({}),
      status: async () => ({}),
      ...overrides.checkoutService,
    },
    paymentService: { verifyFromFrontend: async () => ({}), ...overrides.paymentService },
    webhookService: { handleWebhook: async () => ({ outcome: 'IGNORED' }), ...overrides.webhookService },
    ticketService: {
      participantTicket: async () => ({ ticketId: 'TKT-TEST', ticketPayload: 'opaque-ticket' }),
      viewByToken: async () => ({ ticketId: 'TKT-VIEW', ticketPayload: 'opaque-ticket' }),
      ...overrides.ticketService,
    },
  };
}

test('registration endpoint returns participant-safe checkout fields', async () => {
  const app = createApp(services());
  const response = await request(app)
    .post('/api/registrations')
    .set('X-Registration-Token', token)
    .send({ participant: true });
  assert.equal(response.status, 201);
  assert.equal(response.body.data.registrationId, 'VYR26-ABCDEFGHIJKLMNOPQRST');
  assert.equal(response.body.data.registrationDocId, undefined);
  assert.equal(response.body.data.checkout.amount, 39900);
});

test('ticket view endpoint accepts only the dedicated view credential field', async () => {
  let received;
  const app = createApp(services({
    ticketService: { viewByToken: async (value) => { received = value; return { ticketId: 'TKT-VIEW' }; } },
  }));
  const response = await request(app).post('/api/tickets/view').send({ ticketViewToken: 'vyora26:v:opaque' });
  assert.equal(response.status, 200);
  assert.equal(response.body.data.ticketId, 'TKT-VIEW');
  assert.equal(received, 'vyora26:v:opaque');
  assert.equal((await request(app).post('/api/tickets/view').send({ ticketViewToken: 'x', registrationStatus: 'CONFIRMED' })).status, 400);
});

test('participant ticket endpoint uses the existing recovery-token boundary', async () => {
  let received;
  const app = createApp(services({
    ticketService: { participantTicket: async (registrationId, recoveryHash) => {
      received = { registrationId, recoveryHash };
      return { ticketId: 'TKT-TEST', ticketPayload: 'vyora26:t:opaque' };
    } },
  }));
  const response = await request(app)
    .post('/api/registrations/ticket')
    .set('X-Registration-Token', token)
    .send({ registrationId: 'VYR26-TEST' });
  assert.equal(response.status, 200);
  assert.equal(response.body.data.ticketId, 'TKT-TEST');
  assert.equal(received.registrationId, 'VYR26-TEST');
  assert.match(received.recoveryHash, /^[a-f0-9]{64}$/);
  assert.equal((await request(app).post('/api/registrations/ticket').send({ registrationId: 'VYR26-TEST' })).status, 400);
});

test('registration endpoint requires an opaque recovery token', async () => {
  const app = createApp(services());
  const response = await request(app).post('/api/registrations').send({});
  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, 'INVALID_RECOVERY_TOKEN');
});

test('registration endpoint uses the consistent safe error envelope', async () => {
  const app = createApp(services({
    checkoutService: {
      start: async () => { throw new AppError('WORKSHOP_FULL', 'The selected workshop is full.', 409); },
    },
  }));
  const response = await request(app)
    .post('/api/registrations')
    .set('X-Registration-Token', token)
    .send({});
  assert.equal(response.status, 409);
  assert.deepEqual(response.body, {
    error: { code: 'WORKSHOP_FULL', message: 'The selected workshop is full.' },
  });
});

test('webhook route verifies the exact raw request body before JSON parsing', async () => {
  const secret = 'webhook-test-secret';
  let captured;
  const paymentService = {
    enqueueCapture: async (value) => { captured = value; return { outcome: 'CONFIRMED' }; },
    recordFailedWebhook: async () => ({ outcome: 'RECORDED' }),
  };
  const webhookService = createWebhookService({ paymentService, getWebhookSecret: () => secret });
  const app = createApp(services({ webhookService: { handleWebhook: webhookService } }));
  const body = JSON.stringify({
    event: 'payment.captured',
    payload: { payment: { entity: { id: 'pay_123', order_id: 'order_123' } } },
  });
  const signature = createHmac('sha256', secret).update(Buffer.from(body)).digest('hex');
  const response = await request(app)
    .post('/api/webhooks/razorpay')
    .set('Content-Type', 'application/json')
    .set('X-Razorpay-Signature', signature)
    .set('X-Razorpay-Event-Id', 'event_123')
    .send(body);
  assert.equal(response.status, 200);
  assert.equal(response.body.data.outcome, 'CONFIRMED');
  assert.deepEqual(captured, { paymentId: 'pay_123', orderId: 'order_123', eventId: 'event_123' });
});

test('webhook route rejects an invalid signature', async () => {
  const webhookService = createWebhookService({
    paymentService: {}, getWebhookSecret: () => 'secret', logger: { error() {} },
  });
  const app = createApp(services({ webhookService: { handleWebhook: webhookService } }));
  const response = await request(app)
    .post('/api/webhooks/razorpay')
    .set('Content-Type', 'application/json')
    .set('X-Razorpay-Signature', '00'.repeat(32))
    .set('X-Razorpay-Event-Id', 'event_bad')
    .send(JSON.stringify({ event: 'payment.captured' }));
  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, 'WEBHOOK_SIGNATURE_INVALID');
});

test('Firebase parsed body cannot replace signed bytes, including whitespace', async () => {
  const { default: express } = await import('express');
  const outer = express();
  const secret = 'mock';
  const raw = '{ "event" : "payment.captured", "payload" : { "payment": {"entity":{"id":"pay_ok","order_id":"order_ok"}} } }';
  const signature = createHmac('sha256', secret).update(raw).digest('hex');
  let calls = 0;
  outer.use(express.json({ verify(req, res, bytes) { req.rawBody = bytes; } }));
  outer.use((req, res, next) => { req.body = {}; next(); });
  outer.use(createApp({ webhookService: { handleWebhook: createWebhookService({
    getWebhookSecret: () => secret,
    paymentService: { enqueueCapture: async ({ paymentId }) => {
      calls++;
      assert.equal(paymentId, 'pay_ok');
      return { outcome: 'QUEUED' };
    } },
  }) } }));
  const post = (body, sig) => {
    const req = request(outer).post('/api/webhooks/razorpay').type('json').set('X-Razorpay-Event-Id', 'evt');
    if (sig) req.set('X-Razorpay-Signature', sig);
    return req.send(body);
  };
  assert.equal((await post(raw, signature)).body.data.outcome, 'QUEUED');
  for (const response of [await post(raw), await post(raw + ' ', signature), await post(raw, signature + 'f')]) {
    assert.equal(response.body.error.code, 'WEBHOOK_SIGNATURE_INVALID');
  }
  assert.equal(calls, 1);
});

test('paused webhook returns a retryable failure and closed registration leaves verification available', async () => {
  const app = createApp({ enabled: key => !['NEW_REGISTRATIONS', 'PAYMENT_WEBHOOKS'].includes(key),
    logger: { error() {} }, paymentService: { verifyFromFrontend: async () => ({ paymentStatus: 'PAID' }) } });
  assert.equal((await request(app).post('/api/webhooks/razorpay')).status, 503);
  assert.equal((await request(app).post('/api/registrations')).status, 409);
  assert.equal((await request(app).post('/api/payments/verify').set('X-Registration-Token', token).send({})).status, 200);
});

test('deployment guard fails closed on missing, inherited and mismatched targets', async () => {
  const { spawnSync } = await import('node:child_process');
  const guard = (project, expected) => spawnSync(process.execPath, ['scripts/check-project.js'], {
    env: { GCLOUD_PROJECT: project, CYLUS_DEPLOY_PROJECT: expected },
  }).status;
  assert.equal(guard('vyora-a76f9', 'vyora-a76f9'), 1);
  assert.equal(guard('cylus-example', ''), 1);
  assert.equal(guard('cylus-example', 'other-example'), 1);
  assert.equal(guard('cylus-example', 'cylus-example'), 0);
});
