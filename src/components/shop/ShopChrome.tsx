"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useContext, useMemo, useState } from "react";
import type { WebsiteConfig } from "@/lib/website";
import {
  addToCart,
  loadCart,
  removeFromCart,
  saveCart,
  cartSubtotal,
  type CartEntry,
} from "@/lib/shop-public";
import { shopTheme, shopThemeStyle, type ShopTheme } from "./ShopTheme";

/**
 * Shop chrome shared by every public page: themed header with navigation
 * (Home / Services / Booking Cart / Book Appointment) and a themed footer.
 * Also owns the booking-cart state so items added on any page are visible
 * everywhere, persisted per shop slug in localStorage.
 */

type ShopContextValue = {
  slug: string;
  config: WebsiteConfig;
  theme: ShopTheme;
  cart: CartEntry[];
  addItem: (entry: CartEntry) => void;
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

export function ShopChrome({
  slug,
  config,
  children,
}: {
  slug: string;
  config: WebsiteConfig;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const theme = useMemo(() => shopTheme(config), [config]);
  const [cart, setCart] = useState<CartEntry[]>(() => loadCart(slug));

  const value: ShopContextValue = {
    slug,
    config,
    theme,
    cart,
    addItem: (entry) => {
      const next = addToCart(slug, entry);
      setCart(next);
      router.refresh(); // re-sync any server-rendered bits after hydration
    },
    removeItem: (serviceId) => setCart(removeFromCart(slug, serviceId)),
    clearCart: () => {
      saveCart(slug, []);
      setCart([]);
    },
    subtotal: cartSubtotal(cart),
  };

  const c = config.content;
  const cartCount = cart.length;

  const nav = [
    { href: `/shop/${slug}`, label: "Home" },
    { href: `/shop/${slug}/services`, label: "Services" },
    { href: `/shop/${slug}/cart`, label: `Booking Cart${cartCount ? ` (${cartCount})` : ""}` },
    { href: `/shop/${slug}/book`, label: "Book Appointment" },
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
