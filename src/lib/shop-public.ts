/**
 * Public shop data access for the customer-facing website (/shop/[slug]).
 *
 * Resolution chain:
 * 1. `usernames/{slug}` (publicly readable per firestore.rules) -> the
 *    business owner's uid (= businessId).
 * 2. `websitePublished/{businessId}` (publicly readable) -> the published
 *    WebsiteConfig. Only published shops resolve; drafts never leak here.
 *
 * Reuses the existing WebsiteConfig / Service data structures from
 * website.ts — no duplicate data models. Firebase is browser-only, so all
 * functions here are client-side.
 */

import { doc, getDoc } from "firebase/firestore";
import { getFirebaseDb } from "./firebase";
import type { Service, StoredWebsite, WebsiteConfig } from "./website";

/** Result of resolving a shop slug to its published website. */
export type ShopLookup =
  | { ok: true; businessId: string; config: WebsiteConfig }
  | { ok: false; reason: "unpublished" | "error" };

/** Reads the public slug reservation map; returns the owner uid or null. */
export async function lookupSlugOwnerUid(slug: string): Promise<string | null> {
  const snap = await getDoc(doc(getFirebaseDb(), "usernames", slug));
  return snap.exists() ? ((snap.data().uid as string) ?? null) : null;
}

/**
 * Loads the published config for a business id from Firestore, falling back
 * to this browser's localStorage mirror when the cloud is unreachable
 * (e.g. updated rules not deployed yet) so the shop stays viewable offline.
 */
export async function loadPublishedConfig(
  businessId: string,
): Promise<WebsiteConfig | null> {
  try {
    const snap = await getDoc(doc(getFirebaseDb(), "websitePublished", businessId));
    if (snap.exists()) {
      const data = snap.data();
      if (data?.config) return data.config as WebsiteConfig;
    }
    return null;
  } catch {
    // Cloud unreachable: use the local mirror only if it has a published copy.
    const local = loadLocalStore(businessId);
    return local?.published ?? null;
  }
}

function loadLocalStore(businessId: string): StoredWebsite | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(`nlbizflow.website.${businessId}`);
    return raw ? (JSON.parse(raw) as StoredWebsite) : null;
  } catch {
    return null;
  }
}

/**
 * Resolves /shop/[slug] to the published shop. A shop is publicly accessible
 * ONLY when a published config exists; anything else is treated as
 * unpublished (never as a crash) so the UI can show a friendly notice.
 */
export async function resolveShop(slug: string): Promise<ShopLookup> {
  try {
    const uid = await lookupSlugOwnerUid(slug);
    if (!uid) return { ok: false, reason: "unpublished" };
    const config = await loadPublishedConfig(uid);
    if (!config) return { ok: false, reason: "unpublished" };
    return { ok: true, businessId: uid, config };
  } catch {
    return { ok: false, reason: "error" };
  }
}

/* ------------------------------------------------------------------ */
/* Service helpers (price / duration)                                  */
/* ------------------------------------------------------------------ */

/** True when the owner provided a usable price string. */
export function hasPrice(service: Service): boolean {
  return !!service.price && service.price.trim().length > 0;
}

/** The display price, or null when the owner did not provide one. */
export function priceOf(service: Service): string | null {
  return hasPrice(service) ? service.price.trim() : null;
}

/**
 * Duration lives on an optional `duration` field that the Owner Website
 * Builder does not write yet (integration extension point). Returns null
 * when absent — the UI hides duration entirely in that case.
 */
export function durationOf(service: Service): string | null {
  const raw = (service as Service & { duration?: string }).duration;
  return raw && raw.trim() ? raw.trim() : null;
}

/** True when the service can be booked (duration => schedulable). */
export function isBookable(service: Service): boolean {
  return durationOf(service) !== null;
}

/* ------------------------------------------------------------------ */
/* Booking cart (localStorage, per shop slug)                          */
/* ------------------------------------------------------------------ */

export type CartEntry = {
  serviceId: string;
  name: string;
  price: string | null; // null => final price confirmed by the business
  duration: string | null;
};

const cartKey = (slug: string) => `nlbizflow.shopcart.${slug}`;

export function loadCart(slug: string): CartEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(cartKey(slug));
    const parsed = raw ? JSON.parse(raw) : null;
    return Array.isArray(parsed) ? (parsed as CartEntry[]) : [];
  } catch {
    return [];
  }
}

export function saveCart(slug: string, items: CartEntry[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(cartKey(slug), JSON.stringify(items));
}

/**
 * Adds a service to the cart (deduplicated by serviceId). Returns the
 * updated cart so callers keep a single source of truth.
 */
export function addToCart(slug: string, entry: CartEntry): CartEntry[] {
  const items = loadCart(slug);
  if (items.some((i) => i.serviceId === entry.serviceId)) return items;
  const next = [...items, entry];
  saveCart(slug, next);
  return next;
}

export function removeFromCart(slug: string, serviceId: string): CartEntry[] {
  const next = loadCart(slug).filter((i) => i.serviceId !== serviceId);
  saveCart(slug, next);
  return next;
}

export function clearCart(slug: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(cartKey(slug));
}

/**
 * Subtotal is shown ONLY when every cart entry has a confirmed price; any
 * unpriced service means the business confirms the final total.
 */
export function cartSubtotal(items: CartEntry[]): number | null {
  if (items.length === 0) return null;
  if (items.some((i) => i.price === null)) return null;
  const total = items.reduce((sum, i) => sum + (parseFloat(i.price!) || 0), 0);
  return Number.isNaN(total) ? null : total;
}
