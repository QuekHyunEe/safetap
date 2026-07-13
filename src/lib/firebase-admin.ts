import * as admin from 'firebase-admin';

const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID;
const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY;

export const isFirebaseAdminConfigured = !!(projectId && clientEmail && privateKey);

let firebaseAdminApp: admin.app.App | null = null;

if (isFirebaseAdminConfigured) {
  try {
    if (admin.apps.length === 0) {
      firebaseAdminApp = admin.initializeApp({
        credential: admin.credential.cert({
          projectId,
          clientEmail,
          // Handle newline characters in private key strings
          privateKey: privateKey ? privateKey.replace(/\\n/g, '\n') : undefined,
        }),
      });
    } else {
      firebaseAdminApp = admin.app();
    }
  } catch (e) {
    console.error('Firebase Admin initialization error:', e);
  }
}

export { firebaseAdminApp };
