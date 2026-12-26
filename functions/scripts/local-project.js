export function assertLocalProject(auth = false) {
  const local = (host) => /^127\.0\.0\.1:\d+$/.test(host);
  if (process.env.GCLOUD_PROJECT !== 'demo-cylus' || !local(process.env.FIRESTORE_EMULATOR_HOST)
    || (auth && !local(process.env.FIREBASE_AUTH_EMULATOR_HOST))) {
    throw new Error('Only the loopback demo-cylus emulators are supported.');
  }
}
