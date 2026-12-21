import "server-only";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

/** The Firestore client, or null when Firebase isn't configured (then the app uses in-memory demo data). */
export function firestore(): Firestore | null {
  const { FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY } = process.env;
  if (!FIREBASE_PROJECT_ID || !FIREBASE_CLIENT_EMAIL || !FIREBASE_PRIVATE_KEY) return null;

  if (!getApps().length) {
    const app = initializeApp({
      credential: cert({
        projectId: FIREBASE_PROJECT_ID,
        clientEmail: FIREBASE_CLIENT_EMAIL,
        // Env vars usually store the key with literal "\n" sequences.
        privateKey: FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
      }),
    });
    // Optional fields such as quantity may be undefined; skip them instead of failing.
    getFirestore(app).settings({ ignoreUndefinedProperties: true });
  }
  return getFirestore();
}
