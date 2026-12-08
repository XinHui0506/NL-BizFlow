"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useShop } from "@/components/shop/ShopChrome";
import { ShopButton, ShopCard } from "@/components/shop/ShopTheme";
import {
  cartPriceSummary,
  entryQuantity,
  formatRM,
  parsePrice,
} from "@/lib/shop-public";
import { useCustomerSession } from "@/lib/customer-session";
import type { BookingDraft } from "@/lib/shop-scheduling";

/**
 * Appointment detail view for ONE booking owned by the signed-in customer.
 *
 * SECURITY: the booking is looked up in THIS shop's store and rendered only
 * when its customerUid matches the signed-in customer. Opening someone
 * else's reference by URL (or an unknown reference) renders a not-found
 * state — ownership is checked on every render, not just navigation.
 *
 * Only fields that exist in the BookingDraft record are displayed; prices
 * follow the same missing-price rules as the cart (never RM0 for missing).
 * Payment status is not part of the data model, so no payment section is
 * rendered.
 */
export default function BookingDetailsShell({
  slug,
  bookingId,
}: {
  slug: string;
  bookingId: string;
}) {
  const { config } = useShop();
  const session = useCustomerSession();

  const booking = useMemo<BookingDraft | null>(() => {
    if (session.state !== "signedIn") return null;
    try {
      const raw = window.localStorage.getItem(`nlbizflow.bookings.${slug}`);
      const parsed = raw ? (JSON.parse(raw) as BookingDraft[]) : [];
      const decoded = decodeURIComponent(bookingId);
      const found = parsed.find((b) => b.reference === decoded);
      // Ownership guard: only the booking's own customer may view it.
      return found && found.customerUid === session.user.uid ? found : null;
    } catch {
      return null;
    }
  }, [slug, bookingId, session]);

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
            <p className="font-semibold">Sign in to view this appointment.</p>
            <div className="mt-4">
              <ShopButton
                href={`/shop/${slug}/account?next=${encodeURIComponent(`/shop/${slug}/history/${bookingId}`)}`}
              >
                Sign In
              </ShopButton>
            </div>
          </ShopCard>
        </div>
      </section>
    );
  }

  if (!booking) {
    return (
      <section className="px-5 py-16 text-center">
        <div className="mx-auto max-w-md">
          <ShopCard className="p-8">
            <p className="font-semibold">Appointment not found.</p>
            <p className="mt-1 text-sm opacity-70">
              This appointment does not exist or does not belong to your
              account.
            </p>
            <div className="mt-4">
              <ShopButton href={`/shop/${slug}/history`} variant="outline">
                Back to Appointment History
              </ShopButton>
            </div>
          </ShopCard>
        </div>
      </section>
    );
  }

  const summary = cartPriceSummary(booking.items.map((i) => ({
    serviceId: i.serviceId,
    name: i.name,
    price: i.price,
    duration: null,
    quantity: entryQuantity(i),
  })));
  const allPriced = booking.items.length > 0 && summary.unpricedCount === 0;
  const status = booking.status ?? "pending";

  return (
    <section className="px-5 py-10 sm:px-12">
      <div className="mx-auto max-w-2xl space-y-4">
        <Link
          href={`/shop/${slug}/history`}
          className="text-sm font-semibold underline opacity-70"
        >
          ← Back to Appointment History
        </Link>

        <ShopCard className="p-6">
          {/* Appointment information */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold sm:text-2xl">Appointment</h1>
              <p className="mt-1 text-xs opacity-60">Ref {booking.reference}</p>
            </div>
            <span
              className="rounded-full px-3.5 py-1 text-xs font-bold uppercase tracking-wide"
              style={{
                background: "color-mix(in srgb, var(--sp) 25%, transparent)",
                color: "var(--sd)",
              }}
            >
              {status}
            </span>
          </div>
          <div className="mt-4 space-y-1.5 text-sm">
            <Row label="Shop" value={config.content.businessName} />
            <Row label="Booking date" value={booking.dateIso} />
            <Row label="Appointment time" value={booking.time} />
          </div>
        </ShopCard>

        {/* Services / products */}
        {booking.items.length > 0 && (
          <ShopCard className="p-6">
            <h2 className="mb-3 font-bold">Services &amp; Products</h2>
            <ul className="space-y-1.5 text-sm">
              {booking.items.map((item, i) => {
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
            {allPriced && summary.pricedTotal !== null ? (
              <div className="mt-3 flex justify-between border-t pt-3 text-sm" style={{ borderColor: "color-mix(in srgb, var(--sp) 30%, transparent)" }}>
                <span className="font-bold">Subtotal</span>
                <span className="font-bold">{formatRM(summary.pricedTotal)}</span>
              </div>
            ) : summary.pricedTotal !== null ? (
              <div className="mt-3 space-y-1 border-t pt-3 text-sm" style={{ borderColor: "color-mix(in srgb, var(--sp) 30%, transparent)" }}>
                <div className="flex justify-between">
                  <span className="font-semibold opacity-80">
                    Subtotal for priced items
                  </span>
                  <span className="font-bold">{formatRM(summary.pricedTotal)}</span>
                </div>
                <p className="italic opacity-75">
                  The final price will be confirmed by the business.
                </p>
              </div>
            ) : (
              <p className="mt-3 border-t pt-3 text-sm italic opacity-75" style={{ borderColor: "color-mix(in srgb, var(--sp) 30%, transparent)" }}>
                The final price will be confirmed by the business.
              </p>
            )}
          </ShopCard>
        )}

        {/* Customer information (details used for THIS booking) */}
        <ShopCard className="p-6">
          <h2 className="mb-3 font-bold">Customer Information</h2>
          <div className="space-y-1.5 text-sm">
            <Row label="Name" value={booking.name} />
            {booking.email && <Row label="Email" value={booking.email} />}
            <Row label="Phone" value={booking.phone} />
            {booking.notes && <Row label="Notes" value={booking.notes} />}
          </div>
        </ShopCard>

        {/* Payment information — only the fields the data model supports.
            No payment status exists in BookingDraft, so none is shown. */}
        <ShopCard className="p-6">
          <h2 className="mb-3 font-bold">Payment</h2>
          {allPriced && summary.pricedTotal !== null ? (
            <div className="space-y-1.5 text-sm">
              <Row label="Estimated price" value={formatRM(summary.pricedTotal)} />
              <p className="italic opacity-75">
                The final price will be confirmed by the business after your
                appointment.
              </p>
            </div>
          ) : (
            <p className="text-sm italic opacity-75">
              The final price will be confirmed by the business.
            </p>
          )}
        </ShopCard>
      </div>
    </section>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="font-semibold opacity-70">{label}</span>
      <span className="text-right">{value}</span>
    </div>
  );
}
