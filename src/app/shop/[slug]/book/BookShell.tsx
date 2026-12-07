"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useShop } from "@/components/shop/ShopChrome";
import { ShopButton, ShopCard } from "@/components/shop/ShopTheme";
import {
  cartSubtotal,
  clearCart,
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
 * SCHEDULING: slots come from an AvailabilityProvider (shop-scheduling.ts).
 * The current provider is the DEMO one derived from published opening hours;
 * the established availability/booking rules plug in behind the same
 * interface without any changes to this UI.
 */
export default function BookShell({ slug }: { slug: string }) {
  const { config, cart } = useShop();
  const router = useRouter();

  const today = new Date();
  const [dateIso, setDateIso] = useState(() => {
    const d = new Date(today);
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [slots, setSlots] = useState<TimeSlot[] | null>(null);
  const [slotTime, setSlotTime] = useState<string | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Demo availability provider derived from the published opening hours.
  const provider = useMemo(
    () => createDemoAvailability({ hours: config.content.hours }),
    [config.content.hours],
  );

  const loadSlots = async (date: string) => {
    setLoadingSlots(true);
    setSlotTime(null);
    try {
      setSlots(await provider.getSlots(date));
    } finally {
      setLoadingSlots(false);
    }
  };

  // Load slots whenever the selected date changes (first render included).
  const [lastDate, setLastDate] = useState(dateIso);
  if (lastDate !== dateIso) {
    setLastDate(dateIso);
    loadSlots(dateIso);
  }

  const subtotal = cartSubtotal(cart);

  const canSubmit =
    cart.length > 0 && !!slotTime && name.trim() && phone.trim() && !submitting;

  const submit = () => {
    if (!canSubmit || !slotTime) return;
    setSubmitting(true);
    setError(null);

    // INTEGRATION POINT: submit through the real booking pipeline here
    // (Firestore write + the established booking rules). For now the draft
    // is stored locally so the confirmation page can display it.
    const draft: BookingDraft = {
      reference: makeBookingReference(),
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
      })),
      createdAt: new Date().toISOString(),
    };
    try {
      window.localStorage.setItem(
        `nlbizflow.booking.${slug}`,
        JSON.stringify(draft),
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
              <ShopButton href={`/shop/${slug}/services`}>Browse Services</ShopButton>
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
              <p className="text-sm opacity-70">
                Closed on this day — please pick another date.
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
          </div>
          {isDemoAvailability() && (
            <p className="mt-3 text-xs italic opacity-50">
              Demo availability — real booking rules will be integrated later.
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
            {cart.map((c) => (
              <li key={c.serviceId} className="flex justify-between gap-3">
                <span>{c.name}</span>
                <span className="font-semibold">
                  {c.price ?? <span className="italic opacity-75">price TBC</span>}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm">
            <span className="font-bold">When: </span>
            {dateIso}
            {slotTime ? ` at ${slotTime}` : " — select a time above"}
          </p>
          {subtotal !== null ? (
            <p className="mt-1 text-sm">
              <span className="font-bold">Subtotal: </span>
              {subtotal}
            </p>
          ) : (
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
