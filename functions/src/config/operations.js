// Registration also requires the live Firestore registrationOpen switch.
export const enabled = (key) => (process.env[key] ?? (
  key === 'NEW_REGISTRATIONS' && process.env.FUNCTIONS_EMULATOR !== 'true' ? 'false' : 'true'
)) === 'true';
