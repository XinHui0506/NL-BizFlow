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

/**
 * Extract the opening range that covers a given weekday (expected lowercase),
 * or null when the business is closed that day. Handles:
 * - single-day entries ("Saturday"),
 * - weekday ranges ("Monday – Friday", any dash variant or "to"),
 * - full weekday names and unambiguous prefixes ("Weds", "Thurs").
 * Returns null (not "all booked") when nothing matches, so the UI shows a
 * configuration problem instead of pretending every slot is taken.
 */
function openingRangeFor(hours: { days: string; time: string }[], weekday: string): string | null {
  const w = weekday.toLowerCase().trim();
  if (!w) return null;
  const order = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  const weekdayIndex = order.findIndex((name) => name.startsWith(w) || w.startsWith(name));
  if (weekdayIndex === -1) return null;

  for (const h of hours) {
    if (/closed/i.test(h.time)) continue;
    const d = h.days.toLowerCase();
    if (d.includes(w)) return h.time;
    // Ranges like "Monday – Friday": match by first/last day names.
    const span = h.days.match(/([a-z]+)\s*(?:[-–—]|to)\s*([a-z]+)/i);
    if (span) {
      const resolveDay = (name: string): number => {
        const n = name.toLowerCase().trim();
        const idx = order.findIndex((full) => full.startsWith(n) || n.startsWith(full));
        return idx;
      };
      const a = resolveDay(span[1]);
      const b = resolveDay(span[2]);
      if (a !== -1 && b !== -1 && weekdayIndex >= Math.min(a, b) && weekdayIndex <= Math.max(a, b)) {
        return h.time;
      }
    }
  }
  return null;
}

export type DemoAvailabilityOptions = {
  hours: { days: string; time: string }[];
  /**
   * Start times already taken (booked/blocked) for the queried date as
   * "HH:mm". Pending appointments reserve their time; rejected/cancelled
   * ones release it (they are simply absent from this list). The caller
   * supplies these from the business's booking store — the provider itself
   * never invents availability.
   */
  takenTimes?: string[];
};

/**
 * DEMO provider: derives hourly start times from the shop's published
 * opening hours and marks a time unavailable ONLY when it is in takenTimes.
 * One owner handles one appointment at a time, so any taken start time
 * blocks that slot; since the owner sets durations after the booking, only
 * the start time is matched (no duration overlap is assumed). No Firestore
 * reads happen here — the caller passes the taken list, keeping this module
 * storage-agnostic (localStorage demo today, Firestore rules later).
 */
export function createDemoAvailability(options: DemoAvailabilityOptions): AvailabilityProvider {
  const taken = new Set(options.takenTimes ?? []);
  return {
    async getSlots(dateIso: string): Promise<TimeSlot[]> {
      // toLocaleDateString returns a Capitalized weekday ("Wednesday"); the
      // matching below operates on lowercase names, so normalize here.
      const weekday = new Date(`${dateIso}T00:00:00`)
        .toLocaleDateString("en-US", { weekday: "long" })
        .toLowerCase();
      const range = openingRangeFor(options.hours, weekday);
      if (!range) return [];

      const parsed = parseRange(range);
      if (!parsed) return [];

      const slots: TimeSlot[] = [];
      for (let t = parsed.start; t < parsed.end; t += 60) {
        const time = `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
        // A start time taken by a pending appointment is unavailable; every
        // other hour inside operating hours is offered.
        slots.push({ time, available: !taken.has(time) });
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
  items: { serviceId: string; name: string; price: string | null; quantity?: number }[];
  createdAt: string;
  /** uid of the signed-in customer; undefined for pre-account bookings. */
  customerUid?: string;
  /** "pending" until the owner confirms or rejects (releasing the slot). */
  status?: "pending" | "confirmed" | "rejected" | "cancelled";
};
