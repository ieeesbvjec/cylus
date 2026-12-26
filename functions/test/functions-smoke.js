import assert from 'node:assert/strict';

const response = await fetch(
  'http://127.0.0.1:15001/demo-cylus/asia-south1/api/api/registrations',
  {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({}),
  },
);

const body = await response.json();
assert.equal(response.status, 400, JSON.stringify(body));
assert.equal(body.error.code, 'INVALID_RECOVERY_TOKEN');

const adminResponse = await fetch(
  'http://127.0.0.1:15001/demo-cylus/asia-south1/api/api/admin/registrations',
);
const adminBody = await adminResponse.json();
assert.equal(adminResponse.status, 401, JSON.stringify(adminBody));
assert.equal(adminBody.error.code, 'ADMIN_AUTH_REQUIRED');

console.log('Functions emulator public and protected routing/error smoke tests passed.');

// A valid signed event for an unknown order reaches local lookup only.
const { createHmac } = await import('node:crypto');
const raw = '{ "event": "payment.captured", "payload":{"payment":{"entity":{"id":"pay_mock","order_id":"order_unknown"}}} }';
const hook = await fetch('http://127.0.0.1:15001/demo-cylus/asia-south1/api/api/webhooks/razorpay', {
  method: 'POST',
  headers: { 'content-type': 'application/json', 'x-razorpay-event-id': 'evt_local',
    'x-razorpay-signature': createHmac('sha256', 'local-only-webhook').update(raw).digest('hex') },
  body: raw,
});
assert.equal((await hook.json()).error.code, 'REGISTRATION_NOT_FOUND');
console.log('Functions emulator raw webhook body verified.');
