/**
 * Firestore persistence for website drafts and published sites.
 *
 * Data model (both collections locked to the owning owner by firestore.rules):
 * - websiteDrafts/{businessId}  -> { ownerUid, config, updatedAt }
 * - websitePublished/{businessId} -> { ownerUid, config, publishedAt }
 *
 * The published slot is separate from the draft: saving a draft NEVER
 * touches the published document, and only publishWebsite() writes to
 * websitePublished. Unpublishing deletes the published document, which makes
 * the public site unavailable.
 *
 * Spark-plan friendly: plain client Firestore reads/writes only — no Admin
 * SDK, no Cloud Functions. Product images inside the config are stored as
 * small data URLs (the editor caps uploads at 800px/~100KB) rather than
 * large Base64 blobs; the rules cap document size at 900KB as a guardrail.
 */

import {
  deleteDoc,
  doc,
  getDoc,
  getFirestore,
  setDoc,
} from "firebase/firestore";
import { getFirebaseAuth, getFirebaseDb } from "./firebase";
import type { StoredWebsite, WebsiteConfig } from "./website";

function draftRef(businessId: string) {
  return doc(getFirebaseDb(), "websiteDrafts", businessId);
}

function publishedRef(businessId: string) {
  return doc(getFirebaseDb(), "websitePublished", businessId);
}

function requireOwnerUid(): string {
  const uid = getFirebaseAuth().currentUser?.uid;
  if (!uid) throw new Error("You must be signed in to save your website.");
  return uid;
}

/** Loads this owner's draft and published config for a business (or nulls). */
export async function loadWebsiteRemote(
  businessId: string,
): Promise<StoredWebsite> {
  const empty: StoredWebsite = { draft: null, published: null, publishedAt: null };
  const uid = getFirebaseAuth().currentUser?.uid ?? null;
  // The published document is public (it IS the customer-facing website) and
  // must load for everyone, signed in or not.
  const pubSnap = await getDoc(publishedRef(businessId));
  // The draft is owner-only. For signed-out visitors the read is denied by
  // the rules — treat that as "no draft" instead of failing the whole load,
  // so the public site can still render the published version.
  const draftSnap = uid
    ? await getDoc(draftRef(businessId)).catch(() => null)
    : null;
  const draft = draftSnap?.exists()
    ? ((draftSnap.data().config as WebsiteConfig) ?? null)
    : null;
  const published = pubSnap.exists()
    ? ((pubSnap.data().config as WebsiteConfig) ?? null)
    : null;
  const publishedAt = pubSnap.exists()
    ? ((pubSnap.data().publishedAt as string) ?? null)
    : null;
  // Only return documents that really belong to this owner. The rules
  // already enforce this, but the extra check keeps stale state from
  // being shown after an account switch. (Visitors have no uid — the
  // published document is public, so it is returned as-is.)
  if (draftSnap?.exists() && draftSnap.data().ownerUid !== uid) return empty;
  if (uid && pubSnap.exists() && pubSnap.data().ownerUid !== uid) return empty;
  return { draft, published, publishedAt };
}

/**
 * Saves ONLY the draft document. The published document is untouched, so the
 * live website keeps running the last published version.
 */
export async function saveDraftRemote(config: WebsiteConfig): Promise<void> {
  const uid = requireOwnerUid();
  await setDoc(
    draftRef(config.businessId),
    {
      ownerUid: uid,
      config: { ...config, updatedAt: new Date().toISOString() },
      updatedAt: new Date().toISOString(),
    },
    { merge: false },
  );
}

/**
 * Publishes: copies the config into the published document (replacing the
 * previous public version) and syncs the draft so future edits continue from
 * the published state.
 */
export async function publishWebsiteRemote(
  config: WebsiteConfig,
): Promise<void> {
  const uid = requireOwnerUid();
  const now = new Date().toISOString();
  await setDoc(publishedRef(config.businessId), {
    ownerUid: uid,
    config: { ...config, updatedAt: now },
    publishedAt: now,
  });
  await setDoc(
    draftRef(config.businessId),
    {
      ownerUid: uid,
      config: { ...config, updatedAt: now },
      updatedAt: now,
    },
  );
}

/** Unpublishes: deletes the published document. Draft is kept. */
export async function unpublishWebsiteRemote(businessId: string): Promise<void> {
  requireOwnerUid();
  await deleteDoc(publishedRef(businessId));
}

/**
 * Deletes ALL website data for a business: the draft and the published
 * document. Called as part of business deletion. Owner-authorized by the
 * security rules (ownerUid must match the signed-in user), so an owner can
 * never delete another account's website data.
 */
export async function deleteWebsiteDataRemote(businessId: string): Promise<void> {
  requireOwnerUid();
  await Promise.all([
    deleteDoc(draftRef(businessId)),
    deleteDoc(publishedRef(businessId)),
  ]);
}
