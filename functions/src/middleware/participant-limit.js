import { createHash } from 'node:crypto';
import { Timestamp } from 'firebase-admin/firestore';
import { AppError } from '../errors.js';

export function participantLimit(db, clock = Date.now) {
  return async (req, res, next) => {
    const now = clock();
    const path = (req.baseUrl + (req.path || '')).toLowerCase().replace(/\/$/, '');
    const group = ['/api/registrations', '/api/registrations/retry'].includes(path) ? 'create'
      : path === '/api/payments/verify' ? 'verify' : 'lookup';
    const token = req.get('x-registration-token') || req.body?.ticketViewToken;
    const buckets = [[`network:${req.ip}`, group === 'create' ? 120 : 300]];
    if (typeof token === 'string') buckets.push([`credential:${token}`, group === 'lookup' ? 60 : 12]);
    const refs = buckets.map(([key]) => db.collection('participantLimits').doc(
      createHash('sha256').update(group + ':' + key).digest('hex'),
    ));
    await db.runTransaction(async (tx) => {
      const docs = await tx.getAll(...refs);
      docs.forEach((doc, i) => {
        const state = doc.data();
        const active = state?.expiresAt.toMillis() > now;
        if (active && state.count >= buckets[i][1]) throw new AppError('RATE_LIMITED', 'Please retry later.', 429);
        tx.set(doc.ref, { count: active ? state.count + 1 : 1,
          expiresAt: active ? state.expiresAt : Timestamp.fromMillis(now + 60000) });
      });
    });
    next();
  };
}
