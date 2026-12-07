"use client";

/**
 * Owner session helpers built on the existing Firebase Authentication setup.
 *
 * - `useOwnerSession` subscribes to auth state and exposes the signed-in owner.
 * - `OwnerRoute` guards owner-only pages: while the auth state is resolving it
 *   shows a loading screen; if nobody is signed in it redirects to the login
 *   page. Pages render their content only for a real authenticated owner.
 *
 * NOTE: session persistence uses Firebase Auth's default browser persistence,
 * so a signed-in owner stays signed in across page reloads.
 */

import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getFirebaseAuth } from "./firebase";

export function getCurrentOwner(): User | null {
  return getFirebaseAuth().currentUser;
}

export async function logoutOwner(): Promise<void> {
  await signOut(getFirebaseAuth());
}

/** Subscribes to the Firebase Auth session. */
export function useOwnerSession(): {
  user: User | null;
  loading: boolean;
} {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const auth = getFirebaseAuth();
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return unsub;
  }, []);

  return { user, loading };
}

/**
 * Guard hook for owner-only pages. Returns "loading" while auth resolves,
 * "guest" when the owner must be redirected to login, and "owner" when a
 * signed-in user is present (the page can render).
 */
export function useRequireOwner(): "loading" | "guest" | "owner" {
  const { user, loading } = useOwnerSession();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/owner/login");
    }
  }, [loading, user, router]);

  if (loading) return "loading";
  if (!user) return "guest";
  return "owner";
}

/**
 * One-shot wait for the Firebase auth state to become observable. Resolves
 * immediately if a user is already signed in; otherwise waits for
 * onAuthStateChanged to fire, with a timeout so the caller can never hang.
 * Used right after login, before redirecting, so the destination page's own
 * auth listeners always see the session.
 */
export function waitForOwner(timeoutMs = 5000): Promise<User | null> {
  const auth = getFirebaseAuth();
  if (auth.currentUser) return Promise.resolve(auth.currentUser);
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      unsub();
      resolve(auth.currentUser);
    }, timeoutMs);
    const unsub = onAuthStateChanged(auth, (u) => {
      clearTimeout(timer);
      unsub();
      resolve(u);
    });
  });
}

/** Full-screen loading shell shown while the auth state resolves. */
export function AuthLoadingScreen({ label = "Checking your session…" }: { label?: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-cream">
      <div className="flex flex-col items-center gap-3">
        <span className="flex h-12 w-12 animate-pulse items-center justify-center rounded-2xl bg-golden text-xl font-black text-ink shadow-md shadow-golden/30">
          N
        </span>
        <p className="text-sm text-brown/70">{label}</p>
      </div>
    </div>
  );
}
