"use client";

import Link from "next/link";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { WebsiteConfig } from "@/lib/website";
import {
  addToCart,
  changeQuantity,
  loadCart,
  removeFromCart,
  saveCart,
  cartSubtotal,
  cartTotalQuantity,
  type CartEntry,
} from "@/lib/shop-public";
import { shopTheme, shopThemeStyle, type ShopTheme } from "./ShopTheme";
import { useCustomerSession } from "@/lib/customer-session";

/**
 * Shop chrome shared by every public page: themed header with navigation
 * (Home / Services / Booking Cart / Book Appointment) and a themed footer.
 * Also owns the booking-cart state so items added on any page are visible
 * everywhere, persisted per shop slug in localStorage.
 */

type ShopContextValue = {
  slug: string;
  /** The business owner's uid (= businessId) resolved from the slug. */
  businessId: string | null;
  /** True when rendering the owner's unpublished draft (builder preview). */
  preview: boolean;
  config: WebsiteConfig;
  theme: ShopTheme;
  cart: CartEntry[];
  addItem: (entry: CartEntry) => void;
  /** +/- quantity: delta <0 reaching 0 removes the item. */
  changeItemQuantity: (serviceId: string, delta: number) => void;
  removeItem: (serviceId: string) => void;
  clearCart: () => void;
  subtotal: number | null;
};

const ShopContext = createContext<ShopContextValue | null>(null);

export function useShop(): ShopContextValue {
  const ctx = useContext(ShopContext);
  if (!ctx) throw new Error("useShop must be used inside <ShopChrome>");
  return ctx;
}

/**
 * Session-aware Login / Account navbar entry: "Login" for guests (including
 * while the customer session is still resolving), "Account" once a verified
 * customer profile exists. Styling matches the other nav items exactly.
 */
function AccountNavItem({ slug }: { slug: string }) {
  const session = useCustomerSession();
  const label = session.state === "signedIn" ? "Account" : "User Sign In";
  const navLinkCls =
    "rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors";
  const navLinkStyle: React.CSSProperties = { background: "transparent", color: "var(--sd)" };
  return (
    <Link
      href={`/shop/${slug}/account`}
      className={navLinkCls}
      style={navLinkStyle}
      onMouseEnter={(e) => (e.currentTarget.style.background = "color-mix(in srgb, var(--sp) 18%, transparent)")}
      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
    >
      {label}
    </Link>
  );
}

/**
 * Owner navbar entry — business owners reach the existing owner login with
 * their usual username and password. Kept beside the customer login but
 * visually quieter (outlined) so the two are clearly distinguishable.
 */
function OwnerNavItem() {
  const navLinkCls =
    "rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors";
  const navLinkStyle: React.CSSProperties = {
    border: "1.5px solid color-mix(in srgb, var(--sd) 45%, transparent)",
    color: "var(--sd)",
  };
  return (
    <Link
      href="/owner/login"
      className={navLinkCls}
      style={navLinkStyle}
      onMouseEnter={(e) => (e.currentTarget.style.background = "color-mix(in srgb, var(--sp) 18%, transparent)")}
      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
    >
      Owner Login
    </Link>
  );
}

/**
 * History navbar entry — visible ONLY for signed-in customers (it shows the
 * customer's own appointments, so there is nothing to show a guest). Renders
 * nothing while the session resolves or when signed out, so logging out
 * removes it immediately.
 */
function HistoryNavItem({ slug }: { slug: string }) {
  const session = useCustomerSession();
  if (session.state !== "signedIn") return null;
  const navLinkCls =
    "rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors";
  const navLinkStyle: React.CSSProperties = { background: "transparent", color: "var(--sd)" };
  return (
    <Link
      href={`/shop/${slug}/history`}
      className={navLinkCls}
      style={navLinkStyle}
      onMouseEnter={(e) => (e.currentTarget.style.background = "color-mix(in srgb, var(--sp) 18%, transparent)")}
      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
    >
      History
    </Link>
  );
}

export function ShopChrome({
  slug,
  config,
  businessId = null,
  preview = false,
  children,
}: {
  slug: string;
  config: WebsiteConfig;
  /** Owner uid; supplied by the caller (preview) or resolved from the slug. */
  businessId?: string | null;
  /** Preview mode: rendering the unpublished draft, not the public shop. */
  preview?: boolean;
  children: React.ReactNode;
}) {
  const theme = useMemo(() => shopTheme(config), [config]);
  const [cart, setCart] = useState<CartEntry[]>(() => loadCart(slug));

  // Keep the context cart synchronized with localStorage. The context state
  // is the single source of truth for rendering; these listeners cover the
  // paths React state can miss:
  // - bfcache restores / returning to a tab whose writes happened elsewhere
  //   (pageshow after back/forward navigation),
  // - cart changes made in another tab (the storage event fires only in the
  //   OTHER tab), so the navbar count and cart page can never show stale
  //   data after navigating or switching tabs.
  // All writes still flow through the context actions below, so this never
  // fights with React — it only re-reads persisted state on external events.
  useEffect(() => {
    const resync = () => setCart(loadCart(slug));
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === `nlbizflow.shopcart.${slug}`) resync();
    };
    window.addEventListener("pageshow", resync);
    window.addEventListener("focus", resync);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("pageshow", resync);
      window.removeEventListener("focus", resync);
      window.removeEventListener("storage", onStorage);
    };
  }, [slug]);

  const value: ShopContextValue = {
    slug,
    businessId,
    preview,
    config,
    theme,
    cart,
    addItem: (entry) => {
      const next = addToCart(slug, entry);
      setCart(next);
    },
    changeItemQuantity: (serviceId, delta) =>
      setCart(changeQuantity(slug, serviceId, delta)),
    removeItem: (serviceId) => setCart(removeFromCart(slug, serviceId)),
    clearCart: () => {
      saveCart(slug, []);
      setCart([]);
    },
    subtotal: cartSubtotal(cart),
  };

  const c = config.content;
  // Navbar count = TOTAL UNITS in the cart (sum of quantities), not the
  // number of unique product rows: qty 3 + qty 2 displays as 5.
  const cartCount = cartTotalQuantity(cart);

  const nav = [
    { href: `/shop/${slug}`, label: "Home" },
    { href: `/shop/${slug}/services`, label: "Products" },
    { href: `/shop/${slug}/cart`, label: `Cart${cartCount ? ` (${cartCount})` : ""}` },
  ];

  return (
    <ShopContext.Provider value={value}>
      <div style={shopThemeStyle(theme)} className="flex min-h-screen flex-col">
        <header className="sticky top-0 z-40 border-b" style={{ borderColor: "color-mix(in srgb, var(--sp) 25%, transparent)", background: theme.soft }}>
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <Link href={`/shop/${slug}`} className="flex items-center gap-2.5">
              {c.logoUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={c.logoUrl} alt={`${c.businessName} logo`} className="h-9 w-9 rounded-full object-cover" />
              )}
              <span className="text-base font-bold">{c.businessName}</span>
            </Link>
            <nav className="flex flex-wrap items-center gap-1.5">
              {nav.map((n) => (
                <Link
                  key={n.href}
                  href={n.href}
                  className="rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors"
                  style={{ background: "transparent", color: "var(--sd)" }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = "color-mix(in srgb, var(--sp) 18%, transparent)")}
                  onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                >
                  {n.label}
                </Link>
              ))}
              <HistoryNavItem slug={slug} />
              <AccountNavItem slug={slug} />
              <OwnerNavItem />
            </nav>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="px-4 py-8 text-center text-sm" style={{ background: "color-mix(in srgb, var(--sp) 12%, transparent)" }}>
          <p className="font-bold">{c.businessName}</p>
          {c.tagline && <p className="mt-1 opacity-70">{c.tagline}</p>}
          <div className="mt-2 space-y-0.5 opacity-70">
            {c.phone && <p>📞 {c.phone}</p>}
            {c.email && <p>✉️ {c.email}</p>}
            {c.address && <p>📍 {c.address}</p>}
          </div>
          <p className="mt-4 text-xs opacity-50">Powered by NL BizFlow</p>
        </footer>
      </div>
    </ShopContext.Provider>
  );
}
