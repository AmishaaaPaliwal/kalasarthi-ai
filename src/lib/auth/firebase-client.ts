"use client";

import { firebaseWebConfig } from "./config";

/** Firebase Auth in the browser, loaded only when it's needed. */
export async function firebaseAuth() {
  const [{ getApps, initializeApp }, { getAuth }] = await Promise.all([import("firebase/app"), import("firebase/auth")]);
  const app = getApps()[0] ?? initializeApp(firebaseWebConfig);
  return getAuth(app);
}
