"use client";

/**
 * Customer session helpers on the shared Firebase Auth instance.
 *
 * Being signed in alone does NOT make a user a customer: the session only
 * counts when a customers/{uid} profile exists. Owner accounts therefore
 * never satisfy the customer guard, mirroring how useRequireOwner now
 * verifies businesses/{uid} before granting dashboard access.
 */

import { onAuthStateChanged, type User } from "firebase/auth";
import { useEffect, useState } from "react";
import { getFirebaseAuth } from "./firebase";
import { getCustomerProfile, type CustomerProfile } from "./customer-auth";

export type CustomerSession =
  | { state: "loading" }
  | { state: "signedOut" }
  | { state: "signedIn"; user: User; profile: CustomerProfile };

/**
 * Resolves the shared auth session into a customer-aware state:
 * loading -> signedOut (no user, or user without a customer profile) ->
 * signedIn (user + verified customers/{uid} profile).
 */
export function useCustomerSession(): CustomerSession {
  const [session, setSession] = useState<CustomerSession>({ state: "loading" });

  useEffect(() => {
    const auth = getFirebaseAuth();
    const unsub = onAuthStateChanged(auth, (user) => {
      if (!user) {
        setSession({ state: "signedOut" });
        return;
      }
      setSession({ state: "loading" });
      getCustomerProfile(user.uid).then((profile) => {
        setSession(
          profile ? { state: "signedIn", user, profile } : { state: "signedOut" },
        );
      });
    });
    return unsub;
  }, []);

  return session;
}

/** True once the session is a verified customer (or a signed-out guest). */
export function isCustomerResolved(session: CustomerSession): boolean {
  return session.state !== "loading";
}

/**
 * Validates a post-login redirect target. Only in-app paths that stay within
 * the SAME shop's /shop/{slug}/ segment are allowed; external or absolute
 * URLs and other shops' pages are rejected.
 */
export function safeNextRedirect(next: string | null | undefined, slug: string): string | null {
  if (!next) return null;
  if (!next.startsWith("/")) return null; // absolute/external URLs rejected
  if (next.startsWith("//")) return null; // protocol-relative external URLs
  const prefix = `/shop/${slug}/`;
  if (!next.startsWith(prefix)) return null;
  return next;
}
