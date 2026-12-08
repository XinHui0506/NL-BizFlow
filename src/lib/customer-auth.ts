/**
 * Customer authentication built on the SAME Firebase Auth instance as owners
 * (one project, one Auth — no second app). Roles are separated by profile
 * documents, not by Auth identity:
 *
 * - Customers register with a real email + password; the credential lives
 *   ONLY in Firebase Auth (never Firestore).
 * - The customer role is established by the existence of customers/{uid}
 *   (strictly allowlisted fields, see firestore.rules).
 * - Owner registration is refused for any uid holding a customer profile
 *   (businesses create rule), and customer login here refuses uids that
 *   already run a business — the roles are mutually exclusive.
 *
 * Reserved domain note: owners authenticate through synthetic aliases under
 * @owners.nlbizflow.internal (see owner-auth.ts). Customers always use real
 * email addresses, so the two identifier spaces cannot collide.
 */

import {
  createUserWithEmailAndPassword,
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  type Auth,
  type User,
} from "firebase/auth";
import { doc, getDoc, getFirestore, setDoc } from "firebase/firestore";
import { getFirebaseApp } from "./firebase";

export type CustomerProfile = {
  uid: string;
  email: string;
  name: string;
  phone: string;
  createdAt: string;
};

function requireAuth(): Auth {
  return getAuth(getFirebaseApp());
}

/** Customer profile doc path, matching the firestore.rules allowlist. */
function customerDoc(uid: string) {
  return doc(getFirestore(getFirebaseApp()), "customers", uid);
}

/** Reads a customer profile; null when missing (or unreadable). */
export async function getCustomerProfile(uid: string): Promise<CustomerProfile | null> {
  try {
    const snap = await getDoc(customerDoc(uid));
    return snap.exists() ? (snap.data() as CustomerProfile) : null;
  } catch {
    return null;
  }
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function mapCustomerAuthError(code: string | undefined): string {
  switch (code) {
    case "auth/email-already-in-use":
      return "That email already has an account. Please sign in instead.";
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/weak-password":
      return "Your password is too weak — use at least 8 characters.";
    case "auth/missing-password":
      return "Please enter your password.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Incorrect email or password.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a moment and try again.";
    case "auth/network-request-failed":
      return "Network problem — check your connection and try again.";
    default:
      return "Something went wrong. Please try again.";
  }
}

export type RegisterCustomerInput = {
  name: string;
  email: string;
  phone: string;
  password: string;
};

/**
 * Registers a customer:
 * 1. Creates the Auth account with the REAL email + password.
 * 2. Writes customers/{uid} with the allowlisted profile fields.
 * If the profile write fails (rules not deployed, offline), the just-created
 * Auth account is deleted so no half-registered account is orphaned.
 */
export async function registerCustomer(
  input: RegisterCustomerInput,
): Promise<{ user: User; profile: CustomerProfile }> {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const phone = input.phone.trim();

  if (!name) throw new Error("Please enter your name.");
  if (!EMAIL_RE.test(email)) throw new Error("Please enter a valid email address.");
  if (!phone) throw new Error("Please enter your phone number.");
  if (input.password.length < 8) {
    throw new Error("Please use a password of at least 8 characters.");
  }

  const auth = requireAuth();
  let user: User;
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, input.password);
    user = cred.user;
  } catch (err) {
    throw new Error(mapCustomerAuthError((err as { code?: string })?.code));
  }

  const profile: CustomerProfile = {
    uid: user.uid,
    email,
    name,
    phone,
    createdAt: new Date().toISOString(),
  };
  try {
    await setDoc(customerDoc(user.uid), profile);
  } catch (err) {
    await user.delete().catch(() => undefined);
    throw new Error(
      err instanceof Error
        ? `Could not create your customer profile: ${err.message}`
        : "Could not create your customer profile."
    );
  }
  return { user, profile };
}

/**
 * Signs a customer in with email + password and verifies the CUSTOMER role:
 * the uid must have a customers/{uid} profile. An owner signing in here is
 * rejected (and immediately signed out) so one account cannot straddle roles.
 */
export async function loginCustomer(
  email: string,
  password: string,
): Promise<User> {
  const trimmed = email.trim().toLowerCase();
  if (!EMAIL_RE.test(trimmed)) throw new Error("Please enter a valid email address.");
  if (!password) throw new Error("Please enter your password.");

  const auth = requireAuth();
  let user: User;
  try {
    const cred = await signInWithEmailAndPassword(auth, trimmed, password);
    user = cred.user;
  } catch (err) {
    throw new Error(mapCustomerAuthError((err as { code?: string })?.code));
  }

  const profile = await getCustomerProfile(user.uid);
  if (!profile) {
    await signOut(auth);
    throw new Error(
      "This account is not a customer account. Business owners manage their shop from the owner portal."
    );
  }
  return user;
}

/** Signs the current user out of the shared Auth instance. */
export async function logoutCustomer(): Promise<void> {
  await signOut(requireAuth());
}


