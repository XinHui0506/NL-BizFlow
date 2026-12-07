"use client";

import { useState } from "react";
import { ShopButton, ShopCard } from "@/components/shop/ShopTheme";
import type { BookingDraft } from "@/lib/shop-scheduling";

/**
 * Booking confirmation: reference, appointment details, Pending status.
 * Reads the locally-stored booking draft written by the booking page. When
 * the real booking backend lands, this page can read the submitted record
 * from Firestore instead — the display shape is already the same.
 */
export default function ConfirmationShell({ slug }: { slug: string }) {
  // The booking draft is written to localStorage by the booking page before
  // this route mounts, so reading lazily at first render is always current.
  // useState's lazy initializer runs on the client; during SSR it would
  // throw, hence the guarded read.
  const [booking] = useState<BookingDraft | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.localStorage.getItem(`nlbizflow.booking.${slug}`);
      return raw ? (JSON.parse(raw) as BookingDraft) : null;
    } catch {
      return null;
    }
  });

  if (typeof window === "undefined") return null;

  if (!booking) {
    return (
      <section className="px-5 py-16 text-center">
        <div className="mx-auto max-w-md">
          <ShopCard className="p-8">
            <p className="font-semibold">No recent booking found.</p>
            <div className="mt-4">
              <ShopButton href={`/shop/${slug}`}>Back to Shop Home</ShopButton>
            </div>
          </ShopCard>
        </div>
      </section>
    );
  }

  return (
    <section className="px-5 py-12 sm:px-12">
      <div className="mx-auto max-w-xl">
        <ShopCard className="p-6 text-center">
          <div className="text-4xl">✅</div>
          <h1 className="mt-2 text-2xl font-bold">Booking Requested</h1>
          <p
            className="mx-auto mt-2 w-fit rounded-full px-3.5 py-1 text-xs font-bold uppercase tracking-wide"
            style={{ background: "color-mix(in srgb, var(--sp) 25%, transparent)", color: "var(--sd)" }}
          >
            Status: Pending
          </p>
          <p className="mt-3 text-sm opacity-75">
            The business will confirm your appointment shortly.
          </p>

          <div className="mt-6 space-y-2 text-left text-sm">
            <Row label="Booking reference" value={booking.reference} />
            <Row label="Date" value={booking.dateIso} />
            <Row label="Time" value={booking.time} />
            <Row label="Name" value={booking.name} />
            <Row label="Phone" value={booking.phone} />
            {booking.email && <Row label="Email" value={booking.email} />}
            {booking.notes && <Row label="Notes" value={booking.notes} />}
          </div>

          <div className="mt-5 rounded-xl p-4 text-left" style={{ background: "color-mix(in srgb, var(--sp) 12%, transparent)" }}>
            <p className="mb-2 text-xs font-bold uppercase tracking-wide opacity-60">
              Services
            </p>
            <ul className="space-y-1.5 text-sm">
              {booking.items.map((i) => (
                <li key={i.serviceId} className="flex justify-between gap-3">
                  <span>{i.name}</span>
                  <span className="font-semibold">
                    {i.price ?? <span className="italic opacity-75">price TBC</span>}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <ShopButton href={`/shop/${slug}`}>Back to Shop Home</ShopButton>
            <ShopButton href={`/shop/${slug}/services`} variant="outline">
              Browse More Services
            </ShopButton>
          </div>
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
