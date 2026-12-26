import { getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';

if (process.env.GCLOUD_PROJECT === 'vyora-a76f9') throw new Error('Inherited project is blocked.');
if (getApps().length === 0) initializeApp();

export const db = getFirestore();
export const auth = getAuth();
