"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useShop } from "@/components/shop/ShopChrome";
import { ShopButton, ShopCard } from "@/components/shop/ShopTheme";
import { cartPriceSummary, formatRM, parsePrice, entryQuantity } from "@/lib/shop-public";
import { useCustomerSession } from "@/lib/customer-session";
import type { BookingDraft } from "@/lib/shop-scheduling";

/**
 * Customer appointment history: the signed-in customer's bookings belonging
 * to THIS shop only. Bookings live in the shop-scoped store
 * (`nlbizflow.bookings.{slug}` — pending appointments reserving their start
 * time); entries carrying the customer's uid are theirs. Anything saved
 * before customer accounts existed (no uid attached) belongs to nobody and
 * is never shown.
 *
 * Each card is clickable and opens the booking's detail page
 * (/shop/{slug}/history/{reference}) via a "View Details" affordance.
 */
export default function HistoryShell({ slug }: { slug: string }) {
  const { config } = useShop();
  const session = useCustomerSession();

  const bookings = useMemo(() => {
    if (session.state !== "signedIn") return [];
    try {
      const raw = window.localStorage.getItem(`nlbizflow.bookings.${slug}`);
      const parsed = raw ? (JSON.parse(raw) as BookingDraft[]) : [];
      return parsed
        .filter((b) => b.customerUid === session.user.uid)
        .sort((a, b) => `${b.dateIso}${b.time}`.localeCompare(`${a.dateIso}${a.time}`));
    } catch {
      return [];
    }
  }, [slug, session]);

  if (session.state === "loading") {
    return (
      <section className="px-5 py-16 text-center">
        <p className="text-sm opacity-70">Checking your session…</p>
      </section>
    );
  }

  if (session.state === "signedOut") {
    return (
      <section className="px-5 py-16 text-center">
        <div className="mx-auto max-w-md">
          <ShopCard className="p-8">
            <p className="font-semibold">Sign in to see your appointments.</p>
            <p className="mt-1 text-sm opacity-70">
              Your history shows the bookings you made at this shop.
            </p>
            <div className="mt-4">
              <ShopButton href={`/shop/${slug}/account?next=${encodeURIComponent(`/shop/${slug}/history`)}`}>
                Sign In
              </ShopButton>
            </div>
          </ShopCard>
        </div>
      </section>
    );
  }

  return (
    <section className="px-5 py-10 sm:px-12">
      <div className="mx-auto max-w-2xl">
        <h1 className="mb-2 text-2xl font-bold">Appointment History</h1>
        <p className="mb-6 text-sm opacity-70">
          Your appointments at {config.content.businessName}.
        </p>

        {bookings.length === 0 ? (
          <ShopCard className="p-8 text-center">
            <p className="font-semibold">No appointments yet.</p>
            <p className="mt-1 text-sm opacity-70">
              Bookings you make at this shop will appear here.
            </p>
            <div className="mt-4">
              <ShopButton href={`/shop/${slug}/services`}>Browse Products</ShopButton>
            </div>
          </ShopCard>
        ) : (
          <div className="space-y-3">
            {bookings.map((b) => {
              const summary = cartPriceSummary(b.items.map((i) => ({
                serviceId: i.serviceId,
                name: i.name,
                price: i.price,
                duration: null,
                quantity: entryQuantity(i),
              })));
              const allPriced = b.items.length > 0 && summary.unpricedCount === 0;
              return (
                <Link
                  key={b.reference}
                  href={`/shop/${slug}/history/${encodeURIComponent(b.reference)}`}
                  className="block"
                >
                  <ShopCard className="p-4 transition-transform hover:-translate-y-0.5">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="font-bold">
                          {b.dateIso} at {b.time}
                        </p>
                        <p className="text-xs opacity-60">Ref {b.reference}</p>
                      </div>
                      <span
                        className="rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide"
                        style={{
                          background: "color-mix(in srgb, var(--sp) 25%, transparent)",
                          color: "var(--sd)",
                        }}
                      >
                        {b.status ?? "Pending"}
                      </span>
                    </div>
                    {b.items && b.items.length > 0 && (
                      <ul className="mt-3 space-y-1 text-sm">
                        {b.items.map((item, i) => {
                          const qty = entryQuantity(item);
                          const unit = parsePrice(item.price);
                          return (
                            <li key={i} className="flex justify-between gap-3">
                              <span>
                                {item.name}
                                {qty > 1 && ` × ${qty}`}
                              </span>
                              <span className="font-semibold">
                                {unit !== null ? formatRM(unit * qty) : null}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                    <div className="mt-3 flex items-center justify-between">
                      {/* Case A: full total; Case B: partial; Case C: nothing */}
                      <span className="text-sm font-bold">
                        {allPriced && summary.pricedTotal !== null
                          ? formatRM(summary.pricedTotal)
                          : summary.pricedTotal !== null
                            ? `From ${formatRM(summary.pricedTotal)}`
                            : null}
                      </span>
                      <span className="text-xs font-semibold underline opacity-70">
                        View Details →
                      </span>
                    </div>
                  </ShopCard>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
