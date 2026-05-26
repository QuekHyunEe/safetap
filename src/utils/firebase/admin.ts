import * as admin from 'firebase-admin';

/**
 * Initializes the Firebase Admin SDK securely using high-privilege server environment credentials.
 * Ensures the admin context is loaded only once and never leaks private keys to the browser.
 */
function getFirebaseAdmin() {
  if (admin.apps.length > 0) {
    return admin.apps[0];
  }

  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
  // Replace escaped newline characters commonly found in environment private keys
  const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, '\n');

  if (!projectId || !clientEmail || !privateKey) {
    console.warn('Firebase Admin credentials missing. Notification broadcasts will run in mock simulation mode.');
    return null;
  }

  try {
    return admin.initializeApp({
      credential: admin.credential.cert({
        projectId,
        clientEmail,
        privateKey,
      }),
    });
  } catch (error) {
    console.error('Failed to initialize Firebase Admin SDK:', error);
    return null;
  }
}

/**
 * Transmits a push notification message to multiple device registration tokens.
 * @param tokens List of target device registration tokens
 * @param title Alert headline
 * @param body Detailed alert summary text
 */
export async function sendPushNotification(tokens: string[], title: string, body: string) {
  const firebaseAdmin = getFirebaseAdmin();

  if (!firebaseAdmin || tokens.length === 0) {
    console.log(`[Push Simulation Mode] Recipients: ${tokens.length} | Title: "${title}" | Body: "${body}"`);
    return { success: true, simulated: true };
  }

  try {
    const message: admin.messaging.MulticastMessage = {
      tokens,
      notification: {
        title,
        body,
      },
      webpush: {
        notification: {
          icon: '/favicon.ico',
          badge: '/favicon.ico',
        },
      },
    };

    const response = await admin.messaging().sendEachForMulticast(message);
    
    console.log(`FCM Message sent. Success Count: ${response.successCount} | Failure Count: ${response.failureCount}`);
    return {
      success: true,
      successCount: response.successCount,
      failureCount: response.failureCount,
    };

  } catch (error) {
    console.error('Failed to transmit multicast FCM message:', error);
    throw error;
  }
}
