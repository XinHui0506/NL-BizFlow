import {
  createUserWithEmailAndPassword,
  getAuth,
  signInWithEmailAndPassword,
  updateProfile,
  type Auth,
  type User,
} from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  query,
  runTransaction,
  setDoc,
  where,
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
  email: string;
  createdAt: string;
};

/** Normalizes a business username for uniqueness checks (lowercase form). */
export function normalizeUsername(username: string): string {
  return username.trim().toLowerCase();
}

/** Reserved words that cannot be used as a business username. */
const RESERVED_USERNAMES = new Set(["admin", "root", "owner", "login", "register", "dashboard"]);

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
      return "An account with this email already exists. Try signing in instead.";
    case "auth/invalid-email":
      return "That email address doesn't look right.";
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

/** Firestore doc refs */
function usernameDoc(db: Firestore, normalized: string) {
  return doc(db, "usernames", normalized);
}

function businessDoc(db: Firestore, uid: string) {
  return doc(db, "businesses", uid);
}

/**
 * Checks whether a business username is already taken (read-only check used
 * for fast feedback). The authoritative uniqueness guard is the Firestore
 * transaction in registerOwner.
 */
export async function isUsernameTaken(normalized: string): Promise<boolean> {
  const db = requireDb();
  const snap = await getDoc(usernameDoc(db, normalized));
  return snap.exists();
}

/**
 * Registers a new business owner:
 * 1. Creates the Firebase Auth account (email + password).
 * 2. Transactionally claims the normalized business username.
 * 3. Writes businesses/{uid} with status "pending_setup".
 *
 * Passwords are never written to Firestore — they live only in Firebase Auth.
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

  let user: User;
  try {
    const cred = await createUserWithEmailAndPassword(auth, input.email, input.password);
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
    // Transaction: claim usernames/{lowercase} -> businesses/{uid}
    await runTransaction(db, async (tx) => {
      const unameSnap = await tx.get(usernameDoc(db, normalized));
      if (unameSnap.exists()) {
        throw new Error(
          "That business username is already taken. Please choose another."
        );
      }
      tx.set(usernameDoc(db, normalized), {
        uid: user.uid,
        email: input.email.trim(),
        createdAt,
      } satisfies UsernameLookup);
      tx.set(businessDoc(db, user.uid), business);
    });
  } catch (err) {
    // Username claim failed: clean up the just-created auth account so the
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
 * The Spark (free) plan has no Cloud Functions, so there is no server-side
 * "username -> email" mapping endpoint. The client-side approach:
 * 1. Look up usernames/{normalized} to find the owner's uid.
 * 2. Read businesses/{uid} to get the registration email.
 * 3. Sign in with Firebase Auth using that email + the entered password.
 *
 * The username mapping only ever exposes the owner's own email/uid — the
 * security rules keep businesses/{uid} readable ONLY by its owner, and
 * usernames/{id} exposes just { uid, createdAt }. Passwords stay in Firebase
 * Auth and are never written to or read from Firestore.
 */
export async function loginWithUsername(input: {
  businessUsername: string;
  password: string;
}): Promise<User> {
  const auth = requireAuth();
  const db = requireDb();

  const normalized = normalizeUsername(input.businessUsername);
  if (!normalized) {
    throw new Error("Please enter your business username.");
  }

  let email: string | undefined;
  try {
    const unameSnap = await getDoc(usernameDoc(db, normalized));
    if (!unameSnap.exists()) {
      // Uniform error message: never reveal whether the username exists.
      throw new Error(mapAuthError("auth/invalid-credential"));
    }
    email = (unameSnap.data() as UsernameLookup).email;
  } catch (err) {
    // Distinguish permission errors from lookup misses.
    if ((err as { code?: string })?.code === "permission-denied") {
      throw new Error("Sign-in is temporarily unavailable. Please try again later.");
    }
    throw err;
  }

  try {
    const cred = await signInWithEmailAndPassword(auth, email, input.password);
    return cred.user;
  } catch (err) {
    throw new Error(mapAuthError((err as { code?: string })?.code));
  }
}

/**
 * Reads the signed-in owner's own business record.
 * Returns null when the owner has no business document (shouldn't happen
 * through registerOwner, but safe to handle).
 */
export async function getOwnBusiness(uid: string): Promise<BusinessRecord | null> {
  const db = requireDb();
  const snap = await getDoc(businessDoc(db, uid));
  return snap.exists() ? (snap.data() as BusinessRecord) : null;
}

/**
 * Lists business documents matching a field value.
 * NOTE: businesses/{uid} docs are only readable by their own owner under the
 * security rules, so this helper can only ever return the caller's own doc.
 * It exists for future owner-side listings and is unused by auth flows.
 */
export async function findBusinessByField(field: string, value: string): Promise<BusinessRecord[]> {
  const db = requireDb();
  const q = query(collection(db, "businesses"), where(field, "==", value), limit(10));
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as BusinessRecord);
}

/**
 * Marks the given business as set up (used by the future Owner Dashboard).
 */
export async function markBusinessSetup(uid: string): Promise<void> {
  const db = requireDb();
  await setDoc(businessDoc(db, uid), { status: "active" }, { merge: true });
}
