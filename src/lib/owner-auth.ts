import {
  createUserWithEmailAndPassword,
  getAuth,
  signInWithEmailAndPassword,
  updateProfile,
  type Auth,
  type User,
} from "firebase/auth";
import {
  deleteDoc,
  doc,
  getDoc,
  getFirestore,
  runTransaction,
  setDoc,
  type Firestore,
} from "firebase/firestore";
import { getFirebaseApp } from "./firebase";

export type BusinessStatus = "pending_setup";

export type BusinessRecord = {
  uid: string;
  businessName: string;
  businessUsername: string;
  email: string;
  status: BusinessStatus;
  createdAt: string;
};

export type UsernameLookup = {
  uid: string;
  createdAt: string;
};

/**
 * Synthetic-domain alias used as the Firebase Auth identifier.
 * Auth never sends mail to this address — it only needs a unique string.
 * The owner's real email lives privately in businesses/{uid}.email.
 */
export const AUTH_EMAIL_DOMAIN = "owners.nlbizflow.internal";

/** Normalizes a business username for uniqueness checks (lowercase form). */
export function normalizeUsername(username: string): string {
  return username.trim().toLowerCase();
}

/** Deterministic Auth alias derived from the normalized username. */
export function authAliasFor(username: string): string {
  return `${normalizeUsername(username)}@${AUTH_EMAIL_DOMAIN}`;
}

/** Reserved words that cannot be used as a business username. */
const RESERVED_USERNAMES = new Set([
  "admin",
  "root",
  "owner",
  "login",
  "register",
  "dashboard",
]);

export function validateUsernameFormat(username: string): string | null {
  const normalized = normalizeUsername(username);
  if (!/^[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9])$/.test(normalized)) {
    return "Use 3–30 lowercase letters, numbers or hyphens (no spaces).";
  }
  if (RESERVED_USERNAMES.has(normalized)) {
    return "That username is reserved. Please choose another.";
  }
  return null;
}

function requireAuth(): Auth {
  return getAuth(getFirebaseApp());
}

function requireDb(): Firestore {
  return getFirestore(getFirebaseApp());
}

export function mapAuthError(code: string | undefined): string {
  switch (code) {
    case "auth/email-already-in-use":
      // With aliases, this means the username itself is taken.
      return "That business username is already taken. Please choose another.";
    case "auth/invalid-email":
      return "That username contains invalid characters.";
    case "auth/weak-password":
      return "Your password is too weak — use at least 8 characters.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Incorrect username or password.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a moment and try again.";
    case "auth/network-request-failed":
      return "Network problem — check your connection and try again.";
    default:
      return "Something went wrong. Please try again.";
  }
}

function usernameDoc(db: Firestore, normalized: string) {
  return doc(db, "usernames", normalized);
}

function businessDoc(db: Firestore, uid: string) {
  return doc(db, "businesses", uid);
}

/**
 * Registers a new business owner:
 * 1. Creates the Firebase Auth account under the deterministic alias
 *    {username}@owners.nlbizflow.internal (password lives only in Auth).
 * 2. Transactionally claims usernames/{normalized} -> { uid, createdAt }.
 * 3. Writes businesses/{uid} with the owner's real email and status
 *    "pending_setup". Real emails are never placed in the public map.
 *
 * Concurrency: the alias is globally unique in Auth, and usernames/{id} is
 * claimed in a transaction — two simultaneous registrations with the same
 * username cannot both succeed (one loses at Auth creation, the other at the
 * transaction if the username was reserved milliseconds earlier). The loser's
 * Auth account is deleted so nothing is orphaned.
 */
export async function registerOwner(input: {
  businessName: string;
  businessUsername: string;
  email: string;
  password: string;
}): Promise<{ user: User; business: BusinessRecord }> {
  const auth = requireAuth();
  const db = requireDb();

  const formatError = validateUsernameFormat(input.businessUsername);
  if (formatError) {
    throw new Error(formatError);
  }
  const normalized = normalizeUsername(input.businessUsername);
  const alias = authAliasFor(normalized);

  let user: User;
  try {
    const cred = await createUserWithEmailAndPassword(auth, alias, input.password);
    user = cred.user;
  } catch (err) {
    throw new Error(mapAuthError((err as { code?: string })?.code));
  }

  const createdAt = new Date().toISOString();
  const business: BusinessRecord = {
    uid: user.uid,
    businessName: input.businessName.trim(),
    businessUsername: normalized,
    email: input.email.trim(),
    status: "pending_setup",
    createdAt,
  };

  try {
    await runTransaction(db, async (tx) => {
      const unameSnap = await tx.get(usernameDoc(db, normalized));
      if (unameSnap.exists()) {
        throw new Error(
          "That business username is already taken. Please choose another."
        );
      }
      tx.set(usernameDoc(db, normalized), {
        uid: user.uid,
        createdAt,
      } satisfies UsernameLookup);
      tx.set(businessDoc(db, user.uid), business);
    });
  } catch (err) {
    // Username claim failed: clean up the just-created Auth account so the
    // owner can retry with a different username without support help.
    await user.delete().catch(() => undefined);
    throw err instanceof Error ? err : new Error("Registration failed.");
  }

  try {
    await updateProfile(user, { displayName: business.businessName });
  } catch {
    // displayName is cosmetic; ignore failures.
  }

  return { user, business };
}

/**
 * Signs an owner in with Business Username + Password.
 *
 * No Firestore lookup: the Auth identifier is derived deterministically from
 * the username itself. Wrong username and wrong password both surface as
 * auth/invalid-credential from Firebase Auth, so nothing about account
 * existence is revealed. Passwords live only in Firebase Auth.
 */
export async function loginWithUsername(input: {
  businessUsername: string;
  password: string;
}): Promise<User> {
  const auth = requireAuth();

  if (!input.businessUsername.trim()) {
    throw new Error("Please enter your business username.");
  }
  const alias = authAliasFor(input.businessUsername);

  try {
    const cred = await signInWithEmailAndPassword(auth, alias, input.password);
    return cred.user;
  } catch (err) {
    throw new Error(mapAuthError((err as { code?: string })?.code));
  }
}

/**
 * Reads the signed-in owner's own business record (owner-only readable).
 */
export async function getOwnBusiness(uid: string): Promise<BusinessRecord | null> {
  const db = requireDb();
  const snap = await getDoc(businessDoc(db, uid));
  return snap.exists() ? (snap.data() as BusinessRecord) : null;
}

/**
 * Marks the given business as set up (used by the future Owner Dashboard).
 */
export async function markBusinessSetup(uid: string): Promise<void> {
  const db = requireDb();
  await setDoc(businessDoc(db, uid), { status: "active" }, { merge: true });
}

/**
 * Permanently deletes the signed-in owner's own business record
 * (businesses/{uid}). The security rules allow this only for the record's
 * own uid, so an owner can never delete another account's business. The
 * website draft and published documents (keyed by businessId) are deleted
 separately by the caller.
 */
export async function deleteOwnBusiness(uid: string): Promise<void> {
  const db = requireDb();
  await deleteDoc(businessDoc(db, uid));
}
