import { initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

let app: FirebaseApp | undefined;

/**
 * Returns the Firebase app instance, initializing it once per browser session.
 * Safe for Next.js client components: reusing the module-level `app` variable
 * prevents duplicate initialization during React re-renders or fast-refresh
 * reloads. Only call this from client-side code ("use client" components).
 */
export function getFirebaseApp(): FirebaseApp {
  if (typeof window === "undefined") {
    throw new Error(
      "Firebase must only be initialized in the browser (client components)."
    );
  }
  if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
    throw new Error(
      "Firebase configuration is missing. Check that .env.local contains the NEXT_PUBLIC_FIREBASE_* variables."
    );
  }
  return app ?? initializeApp(firebaseConfig);
}

/** Lazily-initialized Firebase Authentication instance. */
export function getFirebaseAuth(): Auth {
  return getAuth(getFirebaseApp());
}

/** Lazily-initialized Cloud Firestore instance. */
export function getFirebaseDb(): Firestore {
  return getFirestore(getFirebaseApp());
}
