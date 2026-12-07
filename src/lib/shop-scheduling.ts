/**
 * Appointment scheduling for the public booking flow.
 *
 * MODULAR BY DESIGN: the rest of the booking UI only talks to the
 * `AvailabilityProvider` interface below. The default implementation is a
 * clearly-labelled DEMO provider that generates plausible slots — it does NOT
 * represent real availability. The established availability / booking rules
 * plug in later by supplying their own provider (e.g. one that checks
 * Firestore bookings against business hours), without touching the UI.
 */

export type TimeSlot = {
  /** 24h "HH:mm" */
  time: string;
  available: boolean;
};

export type AvailabilityProvider = {
  /**
   * Returns the time slots for a given date (yyyy-mm-dd). Implementations
   * decide which slots exist and whether each is available.
   */
  getSlots(dateIso: string): Promise<TimeSlot[]>;
};

const DEMO_LABEL = "demo";

export const isDemoAvailability = (): boolean => true;

/** Parse "09:00 – 18:00" / "09:00-18:00" style ranges from the website hours. */
function parseRange(time: string): { start: number; end: number } | null {
  const m = time.match(/(\d{1,2})[:.]\s?(\d{2})?\s*(?:[-–—]|to)\s*(\d{1,2})[:.]\s?(\d{2})?/i);
  if (!m) return null;
  const start = parseInt(m[1], 10) * 60 + parseInt(m[2] ?? "0", 10);
  const end = parseInt(m[3], 10) * 60 + parseInt(m[4] ?? "0", 10);
  return end > start ? { start, end } : null;
}

/** Extract the opening range that covers a given weekday name, or null (closed). */
function openingRangeFor(hours: { days: string; time: string }[], weekday: string): string | null {
  for (const h of hours) {
    if (/closed/i.test(h.time)) continue;
    const d = h.days.toLowerCase();
    if (d.includes(weekday)) return h.time;
    // Ranges like "Monday – Friday": match by first/last names.
    const span = h.days.match(/([a-z]+)\s*(?:[-–—]|to)\s*([a-z]+)/i);
    if (span) {
      const order = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
      const a = order.indexOf(span[1].toLowerCase().slice(0, 6));
      const b = order.indexOf(span[2].toLowerCase().slice(0, 6));
      const w = order.indexOf(weekday);
      if (a !== -1 && b !== -1 && w !== -1 && w >= Math.min(a, b) && w <= Math.max(a, b)) {
        return h.time;
      }
    }
  }
  return null;
}

export type DemoAvailabilityOptions = {
  hours: { days: string; time: string }[];
};

/**
 * DEMO provider: derives slot times from the shop's published opening hours
 * (hourly), then marks some slots unavailable to simulate existing bookings.
 * Replaced by the real availability rules in a later integration.
 */
export function createDemoAvailability(options: DemoAvailabilityOptions): AvailabilityProvider {
  return {
    async getSlots(dateIso: string): Promise<TimeSlot[]> {
      const weekday = new Date(`${dateIso}T00:00:00`).toLocaleDateString("en-US", {
        weekday: "long",
      });
      const range = openingRangeFor(options.hours, weekday);
      if (!range) return [];

      const parsed = parseRange(range);
      if (!parsed) return [];

      const slots: TimeSlot[] = [];
      for (let t = parsed.start; t < parsed.end; t += 60) {
        const time = `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
        // Deterministic pseudo-availability so the demo feels alive but is
        // stable per (date, slot) during a session.
        const seed = [...`${dateIso}T${time}`].reduce((s, ch) => s + ch.charCodeAt(0), 0);
        slots.push({ time, available: seed % 4 !== 0 });
      }
      return slots;
    },
  };
}

export { DEMO_LABEL };

/** Generates the human-facing booking reference shown on the confirmation page. */
export function makeBookingReference(): string {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return `NB-${code}`;
}

export type BookingDraft = {
  reference: string;
  dateIso: string;
  time: string;
  name: string;
  phone: string;
  email: string;
  notes: string;
  items: { serviceId: string; name: string; price: string | null }[];
  createdAt: string;
};
