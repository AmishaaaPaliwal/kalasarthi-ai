// Firebase web config. These values identify the Firebase project and are meant to be public;
// access is protected by Firebase Auth and by the server checking every session.
export const firebaseWebConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "",
};

/** True when real accounts (Google and email sign-in) are set up. Otherwise only the demo account exists. */
export const firebaseAuthEnabled = !!(firebaseWebConfig.apiKey && firebaseWebConfig.authDomain && firebaseWebConfig.projectId);

/**
 * Sign-in is off for now: everyone uses the shared demo account and no page asks to log in.
 * Set NEXT_PUBLIC_AUTH_ENABLED=on (and redeploy) to bring back the login page and per-artisan data.
 */
export const authEnabled = process.env.NEXT_PUBLIC_AUTH_ENABLED === "on";

export const SESSION_COOKIE = "ks_session";
export const SESSION_DAYS = 5;

/** The shared demo account that owns the sample products and khata. */
export const DEMO_UID = "demo";
export const DEMO_NAME = "Demo Artisan";

/** Pages that need a signed-in artisan. The marketplace stays public. */
export const PROTECTED_PATHS = ["/", "/smart-product-creator", "/inventory", "/digital-khata", "/yojana-mitra", "/marketing"];
