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

import { doc, getDoc, getDocs, collection, query, where, limit } from "firebase/firestore";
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
 * Reverse lookup: finds the shop slug for an owner uid by querying the
 * existing `usernames` collection (no new collection or data model). Used by
 * builder preview, which knows the businessId but not the slug. Returns null
 * when the uid has no username reservation (or the query fails).
 */
export async function lookupSlugForBusiness(businessId: string): Promise<string | null> {
  try {
    const q = query(
      collection(getFirebaseDb(), "usernames"),
      where("uid", "==", businessId),
      limit(1),
    );
    const snap = await getDocs(q);
    return snap.empty ? null : (snap.docs[0].id as string);
  } catch {
    return null;
  }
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
  /** How many units of this item are booked. Defaults to 1 when absent. */
  quantity?: number;
};

/** Normalizes the stored quantity to at least 1 (legacy entries lack it).
 *  Accepts any { quantity?: number } shape — booking-item snapshots don't
 *  carry duration but still have a quantity. */
export function entryQuantity(entry: { quantity?: number }): number {
  const q = entry.quantity ?? 1;
  return Number.isFinite(q) && q >= 1 ? Math.floor(q) : 1;
}

/**
 * Total units in the cart — the sum of every item's quantity. This is what
 * the navbar count displays (qty 3 + qty 2 = 5), not the number of unique
 * product rows.
 */
export function cartTotalQuantity(items: CartEntry[]): number {
  return items.reduce((sum, item) => sum + entryQuantity(item), 0);
}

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
 * Adds a service to the cart. If the service is already present its
 * quantity is INCREMENTED (never a duplicate row); otherwise it is added
 * with quantity 1. Returns the updated cart so callers keep a single
 * source of truth.
 */
export function addToCart(slug: string, entry: CartEntry): CartEntry[] {
  const items = loadCart(slug);
  const existing = items.find((i) => i.serviceId === entry.serviceId);
  let next: CartEntry[];
  if (existing) {
    next = items.map((i) =>
      i.serviceId === entry.serviceId
        ? { ...i, quantity: entryQuantity(i) + 1 }
        : i,
    );
  } else {
    next = [...items, { ...entry, quantity: 1 }];
  }
  saveCart(slug, next);
  return next;
}

/**
 * Changes an item's quantity by a delta. Removing the last unit (reaching
 * 0 or below) removes the item from the cart entirely. Quantity is clamped
 * to at least 1 unless the item is being removed.
 */
export function changeQuantity(
  slug: string,
  serviceId: string,
  delta: number,
): CartEntry[] {
  const items = loadCart(slug);
  const current = items.find((i) => i.serviceId === serviceId);
  if (!current) return items;
  const target = entryQuantity(current) + delta;
  let next: CartEntry[];
  if (target <= 0) {
    // Quantity reached 0: remove the item.
    next = items.filter((i) => i.serviceId !== serviceId);
  } else {
    next = items.map((i) =>
      i.serviceId === serviceId ? { ...i, quantity: target } : i,
    );
  }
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
 * Cart price summary implementing the three display cases:
 * - Case A (all items priced):  pricedTotal is the full subtotal.
 * - Case B (some priced):       pricedTotal covers known prices only and the
 *                               UI must label it as NOT the final total.
 * - Case C (none priced):       pricedTotal is null — UI hides all amounts.
 * An explicitly entered 0 is a price, never "missing"; only blank entries
 * count as unpriced.
 */
export type CartPriceSummary = {
  pricedCount: number;
  unpricedCount: number;
  /** Sum of the priced items, or null when no item has a readable price. */
  pricedTotal: number | null;
};

/** Cart price summary computed from the current cart entries (quantity-aware). */
export function cartPriceSummary(items: CartEntry[]): CartPriceSummary {
  let pricedCount = 0;
  let unpricedCount = 0;
  let total = 0;
  for (const item of items) {
    const value = parsePrice(item.price);
    const qty = entryQuantity(item);
    if (value === null) {
      unpricedCount += qty;
    } else {
      pricedCount += qty;
      total += value * qty;
    }
  }
  return {
    pricedCount,
    unpricedCount,
    pricedTotal: pricedCount > 0 ? total : null,
  };
}

/**
 * Parses an owner-entered price string into a number. Accepts the formats
 * owners actually type: "50", "RM 50", "RM50", "1,234.50", "1.234,50"
 * (Indonesian thousands style), "Rp 100.000". Returns null ONLY for
 * blank/unparseable text — an explicit 0 is returned as 0, never treated as
 * missing. Never invents a value.
 */
export function parsePrice(text: string | null | undefined): number | null {
  if (text === null || text === undefined) return null;
  const raw = String(text).trim();
  if (!raw) return null;
  // Strip currency symbols/letters and spaces; keep digits, separators,
  // minus.
  const cleaned = raw.replace(/[^\d.,-]/g, "");
  if (!cleaned || !/\d/.test(cleaned)) return null;
  let normalized: string;
  if (cleaned.includes(",") && cleaned.includes(".")) {
    // Both separators present: the LAST one is the decimal separator.
    normalized =
      cleaned.lastIndexOf(",") > cleaned.lastIndexOf(".")
        ? cleaned.replace(/\./g, "").replace(",", ".")
        : cleaned.replace(/,/g, "");
  } else if (cleaned.includes(",")) {
    // Comma only: "1,234" (thousands) vs "1,50" (decimal). A single comma
    // followed by exactly 2 digits at the end is a decimal; otherwise it is
    // a thousands separator.
    normalized = /,\d{2}$/.test(cleaned) && !/\d,\d{3}/.test(cleaned)
      ? cleaned.replace(",", ".")
      : cleaned.replace(/,/g, "");
  } else if (cleaned.includes(".")) {
    // Dot only: "1.234" could be thousands (IDR style) or decimals.
    normalized = /\.\d{3}(\.|$)/.test(cleaned) || /^\d{1,3}(\.\d{3})+$/.test(cleaned)
      ? cleaned.replace(/\./g, "")
      : cleaned;
  } else {
    normalized = cleaned;
  }
  const value = parseFloat(normalized);
  return Number.isFinite(value) ? value : null;
}

/** Formats an amount with the shop currency prefix (RM), consistently. */
export function formatRM(amount: number): string {
  return `RM ${amount.toLocaleString("en-MY", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Cart price summary computed from the current cart entries (legacy helper
 * kept for compatibility; returns a number ONLY in Case A — every entry
 * priced — otherwise null).
 */
export function cartSubtotal(items: CartEntry[]): number | null {
  const summary = cartPriceSummary(items);
  return summary.unpricedCount === 0 && items.length > 0
    ? summary.pricedTotal
    : null;
}
