"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useShop } from "@/components/shop/ShopChrome";
import { ShopButton, ShopCard } from "@/components/shop/ShopTheme";
import { useCustomerSession } from "@/lib/customer-session";
import {
  cartPriceSummary,
  clearCart,
  formatRM,
  parsePrice,
  type CartEntry,
} from "@/lib/shop-public";
import {
  createDemoAvailability,
  isDemoAvailability,
  makeBookingReference,
  type BookingDraft,
  type TimeSlot,
} from "@/lib/shop-scheduling";

/**
 * Appointment booking: pick a date + time slot, enter customer details and
 * notes, review the summary, submit.
 *
 * AUTH GATE: browsing, cart and date/time selection need no account. The
 * final submit requires a verified CUSTOMER session (profile, not just an
 * Auth user): a guest is sent to /shop/{slug}/account?next=/shop/{slug}/book
 * with their cart and entered booking details preserved, and continues the
 * submission after signing in.
 *
 * SCHEDULING: slots come from an AvailabilityProvider (shop-scheduling.ts).
 * The current provider is the DEMO one derived from published opening hours;
 * the established availability/booking rules plug in behind the same
 * interface without any changes to this UI.
 */

/** Entered booking details saved across the login redirect. */
type SavedBookingForm = {
  dateIso: string;
  time: string;
  name: string;
  phone: string;
  email: string;
  notes: string;
};

const bookingFormKey = (slug: string) => `nlbizflow.bookingform.${slug}`;

function readSavedBookingForm(slug: string): SavedBookingForm | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(bookingFormKey(slug));
    return raw ? (JSON.parse(raw) as SavedBookingForm) : null;
  } catch {
    return null;
  }
}

export default function BookShell({ slug }: { slug: string }) {
  const { config, cart } = useShop();
  const router = useRouter();
  // Verified customer session (profile checked, not merely an Auth user).
  const session = useCustomerSession();
  // Ref mirror so submit() always reads the latest session state without
  // re-creating the callback; covers the profile lookup still resolving.
  const sessionRef = useRef(session);
  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  // Restored booking details from a login redirect (read once, then cleared).
  const [savedForm] = useState(() => readSavedBookingForm(slug));

  const today = new Date();
  const [dateIso, setDateIso] = useState(() => savedForm?.dateIso ?? (() => {
    const d = new Date(today);
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  })());
  const [slots, setSlots] = useState<TimeSlot[] | null>(null);
  const [slotTime, setSlotTime] = useState<string | null>(savedForm?.time ?? null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [takenTimes, setTakenTimes] = useState<string[]>([]);

  const [name, setName] = useState(savedForm?.name ?? "");
  const [phone, setPhone] = useState(savedForm?.phone ?? "");
  const [email, setEmail] = useState(savedForm?.email ?? "");
  const [notes, setNotes] = useState(savedForm?.notes ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The saved form draft has been consumed into state — drop it so a later
  // visit (or a reload mid-form) never resurrects stale details silently.
  useEffect(() => {
    if (savedForm) {
      window.localStorage.removeItem(bookingFormKey(slug));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Availability from the business's configured operating hours. Taken start
  // times (pending appointments reserve their slot; rejected/cancelled ones
  // release it) come from the per-shop booking store. Until the Firestore
  // booking backend lands, that store is this browser's localStorage — the
  // provider interface stays the same for the real backend.
  const provider = useMemo(
    () => createDemoAvailability({ hours: config.content.hours, takenTimes }),
    [config.content.hours, takenTimes],
  );

  /** Reads locally-booked start times for a date (pending reservations). */
  const readTakenTimes = (date: string): string[] => {
    try {
      const raw = window.localStorage.getItem(`nlbizflow.bookings.${slug}`);
      const parsed = raw ? (JSON.parse(raw) as BookingDraft[]) : [];
      return parsed
        .filter((b) => b.dateIso === date)
        .map((b) => b.time);
    } catch {
      return [];
    }
  };

  const loadSlots = async (date: string) => {
    setLoadingSlots(true);
    setSlotTime(null);
    setTakenTimes(readTakenTimes(date));
    try {
      setSlots(await provider.getSlots(date));
    } finally {
      setLoadingSlots(false);
    }
  };

  // Load slots whenever the selected date changes. Starts null so the first
  // render loads too — required when a saved date/time is restored after the
  // login redirect.
  const [lastDate, setLastDate] = useState<string | null>(null);
  if (lastDate !== dateIso) {
    setLastDate(dateIso);
    loadSlots(dateIso);
  }

  const priceSummary = cartPriceSummary(cart);

  const canSubmit =
    cart.length > 0 && !!slotTime && name.trim() && phone.trim() && !submitting;

  const submit = () => {
    if (!canSubmit || !slotTime) return;

    // AUTH GATE — only the final submit requires a signed-in customer.
    // Browsing, cart, date/time and detail entry all stay open to guests.
    // The verified session (profile check) is read through the ref, so a
    // session still resolving counts as not-yet-signed-in: the customer is
    // sent to sign in and the booking continues afterwards, unchanged.
    if (sessionRef.current.state !== "signedIn") {
      try {
        window.localStorage.setItem(
          bookingFormKey(slug),
          JSON.stringify({
            dateIso,
            time: slotTime,
            name: name.trim(),
            phone: phone.trim(),
            email: email.trim(),
            notes: notes.trim(),
          } satisfies SavedBookingForm),
        );
      } catch {
        // Saved-form persistence is best-effort: without it the customer
        // re-enters details after signing in; the cart survives regardless.
      }
      router.replace(`/shop/${slug}/account?next=${encodeURIComponent(`/shop/${slug}/book`)}`);
      return;
    }

    setSubmitting(true);
    setError(null);

    // DOUBLE-BOOKING RECHECK: availability is re-validated at submit time.
    // A pending appointment reserves its start time; if another booking took
    // the slot between display and submit, the customer is told to pick a
    // different time. (When the Firestore backend lands this becomes an
    // atomic conditional write against the booking store.)
    const freshTaken = readTakenTimes(dateIso);
    if (freshTaken.includes(slotTime)) {
      setSubmitting(false);
      setError(
        "That time was just booked by someone else. Please select another time.",
      );
      loadSlots(dateIso); // refresh the slot list
      return;
    }

    // INTEGRATION POINT: submit through the real booking pipeline here
    // (Firestore write + the established booking rules). For now the booking
    // is stored locally as a PENDING reservation so the confirmation page can
    // display it and its start time blocks the slot for others.
    const draft: BookingDraft = {
      reference: makeBookingReference(),
      // Stamp the signed-in customer (if any) so the History page can show
      // only this customer's appointments. Guest bookings (none today — the
      // submit gate requires sign-in) would carry no uid.
      customerUid:
        sessionRef.current.state === "signedIn"
          ? sessionRef.current.user.uid
          : undefined,
      status: "pending",
      dateIso,
      time: slotTime,
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      notes: notes.trim(),
      items: cart.map((c: CartEntry) => ({
        serviceId: c.serviceId,
        name: c.name,
        price: c.price,
        quantity: c.quantity ?? 1,
      })),
      createdAt: new Date().toISOString(),
    };
    try {
      // Keep the "latest booking" draft for the confirmation page...
      window.localStorage.setItem(
        `nlbizflow.booking.${slug}`,
        JSON.stringify(draft),
      );
      // ...and append it to the shop's booking store: pending appointments
      // reserve their start time (rejected/cancelled ones would be removed
      // here by the owner flow later, releasing the slot).
      const storeRaw = window.localStorage.getItem(`nlbizflow.bookings.${slug}`);
      const store: BookingDraft[] = storeRaw ? JSON.parse(storeRaw) : [];
      store.push(draft);
      window.localStorage.setItem(
        `nlbizflow.bookings.${slug}`,
        JSON.stringify(store),
      );
    } catch {
      // Storage failure would break the confirmation page; surface it.
      setSubmitting(false);
      setError("Could not save your booking locally. Please try again.");
      return;
    }
    clearCart(slug);
    router.push(`/shop/${slug}/confirmation`);
  };

  if (cart.length === 0) {
    return (
      <section className="px-5 py-16 text-center">
        <div className="mx-auto max-w-md">
          <ShopCard className="p-8">
            <p className="font-semibold">No services selected.</p>
            <p className="mt-1 text-sm opacity-70">
              Add services to your booking cart before choosing an appointment.
            </p>
            <div className="mt-4">
              <ShopButton href={`/shop/${slug}/services`}>Browse Products</ShopButton>
            </div>
          </ShopCard>
        </div>
      </section>
    );
  }

  return (
    <section className="px-5 py-10 sm:px-12">
      <div className="mx-auto max-w-2xl space-y-5">
        <h1 className="text-2xl font-bold">Book an Appointment</h1>

        {/* Step 1: date + time */}
        <ShopCard className="p-5">
          <h2 className="mb-3 font-bold">1. Choose Date & Time</h2>
          <input
            type="date"
            value={dateIso}
            min={new Date().toISOString().slice(0, 10)}
            onChange={(e) => setDateIso(e.target.value)}
            className="rounded-xl border px-3 py-2 text-sm"
            style={{ borderColor: "color-mix(in srgb, var(--sp) 45%, transparent)" }}
          />
          <div className="mt-4">
            {loadingSlots || slots === null ? (
              <p className="text-sm opacity-60">Loading available times…</p>
            ) : slots.length === 0 ? (
              config.content.hours.filter((h) => !/closed/i.test(h.time)).length ===
              0 ? (
                <p className="text-sm opacity-70">
                  This shop has not configured its operating hours yet — please
                  contact the business directly to arrange an appointment.
                </p>
              ) : (
                <p className="text-sm opacity-70">
                  Closed on this day — please pick another date.
                </p>
              )
            ) : slots.every((s) => !s.available) ? (
              <p className="text-sm opacity-70">
                No available times on this day — all slots are booked. Please
                pick another date.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {slots.map((s) => (
                  <button
                    key={s.time}
                    disabled={!s.available}
                    onClick={() => setSlotTime(s.time)}
                    className="rounded-full px-3.5 py-1.5 text-sm font-semibold transition-transform enabled:hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:line-through disabled:opacity-35"
                    style={
                      slotTime === s.time
                        ? { background: "var(--sp)", color: "var(--sd)" }
                        : {
                            border: "1.5px solid color-mix(in srgb, var(--sp) 45%, transparent)",
                            color: "var(--sd)",
                          }
                    }
                  >
                    {s.time}
                  </button>
                ))}
              </div>
            )}
            {slots !== null && slots.length > 0 && slotTime && (
              <p className="mt-2 text-sm">
                <span className="font-bold">Selected time: </span>
                {slotTime}
              </p>
            )}
          </div>
          {isDemoAvailability() && (
            <p className="mt-3 text-xs italic opacity-50">
              Availability follows the shop&apos;s operating hours; booked times are
              stored on this device until the central booking backend arrives.
            </p>
          )}
        </ShopCard>

        {/* Step 2: details */}
        <ShopCard className="p-5">
          <h2 className="mb-3 font-bold">2. Your Details</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Full name *">
              <input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
            </Field>
            <Field label="Phone *">
              <input value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} />
            </Field>
            <Field label="Email (optional)" wide>
              <input value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
            </Field>
            <Field label="Booking notes (optional)" wide>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                className={inputCls}
              />
            </Field>
          </div>
        </ShopCard>

        {/* Step 3: review + submit */}
        <ShopCard className="p-5">
          <h2 className="mb-3 font-bold">3. Review & Submit</h2>
          <ul className="space-y-1.5 text-sm">
            {cart.map((c) => {
              const itemPrice = c.price === null ? null : parsePrice(c.price);
              return (
                <li key={c.serviceId} className="flex justify-between gap-3">
                  <span>{c.name}</span>
                  <span className="font-semibold">
                    {itemPrice !== null ? (
                      formatRM(itemPrice)
                    ) : (
                      <span className="italic opacity-75">
                        Final price will be confirmed by the business
                      </span>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-sm">
            <span className="font-bold">When: </span>
            {dateIso}
            {slotTime ? ` at ${slotTime}` : " — select a time above"}
          </p>
          {priceSummary.unpricedCount === 0 && priceSummary.pricedTotal !== null ? (
            // Case A: every item priced — full total
            <p className="mt-1 text-sm">
              <span className="font-bold">Total: </span>
              {formatRM(priceSummary.pricedTotal)}
            </p>
          ) : priceSummary.pricedTotal !== null ? (
            // Case B: partial subtotal, clearly not final
            <div className="mt-1 space-y-1 text-sm">
              <p>
                <span className="font-bold">Subtotal for priced items: </span>
                {formatRM(priceSummary.pricedTotal)}
              </p>
              <p className="italic opacity-80">
                The final price will be confirmed by the business.
              </p>
            </div>
          ) : (
            // Case C: no priced items — no amounts
            <p className="mt-1 text-sm italic opacity-80">
              Final price will be confirmed by the business.
            </p>
          )}
          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
          <div className="mt-4">
            <ShopButton onClick={submit} disabled={!canSubmit}>
              {submitting ? "Submitting…" : "Submit Booking Request"}
            </ShopButton>
          </div>
        </ShopCard>
      </div>
    </section>
  );
}

const inputCls =
  "w-full rounded-xl border px-3 py-2 text-sm outline-none focus:ring-2";

function Field({
  label,
  children,
  wide,
}: {
  label: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <label className={`block text-sm font-semibold ${wide ? "sm:col-span-2" : ""}`}>
      {label}
      <div className="mt-1 font-normal">{children}</div>
    </label>
  );
}
