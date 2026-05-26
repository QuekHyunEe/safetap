import { initializeApp, getApps, getApp } from 'firebase/app';
import { getMessaging, getToken, isSupported } from 'firebase/messaging';
import { createClient } from '../supabase/client';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Initialize Firebase App
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

/**
 * Prompts user for browser notification permission, retrieves FCM web push token,
 * and saves it securely to the Supabase push_tokens database table.
 */
export async function requestNotificationPermission(userId: string) {
  try {
    if (typeof window === 'undefined') return null;

    const messagingSupported = await isSupported();
    if (!messagingSupported) {
      console.warn('Firebase Messaging is not supported in this browser context.');
      return null;
    }

    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      console.warn('Browser notification permission was blocked/denied by the user.');
      return null;
    }

    // Register background service worker with Firebase config parameters
    if ('serviceWorker' in navigator) {
      const swUrl = `/firebase-messaging-sw.js?` +
        `apiKey=${encodeURIComponent(firebaseConfig.apiKey || '')}&` +
        `authDomain=${encodeURIComponent(firebaseConfig.authDomain || '')}&` +
        `projectId=${encodeURIComponent(firebaseConfig.projectId || '')}&` +
        `messagingSenderId=${encodeURIComponent(firebaseConfig.messagingSenderId || '')}&` +
        `appId=${encodeURIComponent(firebaseConfig.appId || '')}`;
      try {
        await navigator.serviceWorker.register(swUrl);
      } catch (err) {
        console.error('Service worker registration failed:', err);
      }
    }

    const messaging = getMessaging(app);
    const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;
    if (!vapidKey) {
      console.warn('Missing NEXT_PUBLIC_FIREBASE_VAPID_KEY env variable. Cannot request push token.');
      return null;
    }
    const token = await getToken(messaging, {
      vapidKey,
    });

    if (token) {
      // Save push token securely to Supabase
      const supabase = createClient();
      await supabase.from('push_tokens').upsert({
        user_id: userId,
        token: token,
        platform: 'web',
        last_seen_at: new Date().toISOString(),
      }, {
        onConflict: 'token',
      });

      return token;
    }

    return null;

  } catch (error) {
    console.error('Failed to resolve Firebase Messaging Token:', error);
    return null;
  }
}
