import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getMessaging, isSupported } from 'firebase/messaging';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Check if we have active configuration
export const isFirebaseConfigured = !!(
  firebaseConfig.apiKey &&
  firebaseConfig.authDomain &&
  firebaseConfig.projectId
);

let app: any = null;
let auth: any = null;

if (typeof window !== 'undefined') {
  if (isFirebaseConfigured) {
    try {
      app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
      auth = getAuth(app);
    } catch (e) {
      console.error('Firebase client initialization error:', e);
    }
  } else {
    console.warn('Firebase environment variables are missing. App running in Sandbox Mode.');
  }
}

export { auth };

// Fetch Firebase Messaging if supported by the browser
export async function getFirebaseMessaging() {
  if (typeof window === 'undefined' || !isFirebaseConfigured) return null;
  try {
    const supported = await isSupported();
    if (supported) {
      if (!app) {
        app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
      }
      return getMessaging(app);
    }
  } catch (e) {
    console.warn('Firebase messaging is not supported or failed to initialize:', e);
  }
  return null;
}
