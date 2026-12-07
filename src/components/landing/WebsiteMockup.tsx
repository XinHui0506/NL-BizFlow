import { IconCalendarCheck, IconStar } from "./icons";

const services = [
  { name: "Signature Haircut", price: "RM 45", duration: "45 min" },
  { name: "Colour & Treatment", price: "RM 120", duration: "1h 30min" },
  { name: "Facial Therapy", price: "RM 68", duration: "1 hour" },
];

export function WebsiteMockup() {
  return (
    <div
      aria-hidden="true"
      className="w-full overflow-hidden rounded-2xl border border-brown/10 bg-white shadow-xl shadow-golden/20"
    >
      {/* Browser chrome */}
      <div className="flex items-center gap-2 border-b border-brown/10 bg-soft px-4 py-3">
        <span className="h-2.5 w-2.5 rounded-full bg-golden" />
        <span className="h-2.5 w-2.5 rounded-full bg-butter" />
        <span className="h-2.5 w-2.5 rounded-full bg-brown/15" />
        <span className="ml-3 rounded-md bg-white px-3 py-1 text-[11px] font-medium text-brown/60">
          lilysalon.nlbizflow.com
        </span>
      </div>

      {/* Mini site header */}
      <div className="flex items-center justify-between border-b border-brown/10 bg-butter/60 px-5 py-3">
        <div className="flex items-center gap-2">
          <span className="h-6 w-6 rounded-lg bg-golden" />
          <span className="text-xs font-bold text-ink">Lily&apos;s Salon</span>
        </div>
        <div className="flex gap-2">
          {["Services", "About", "Book"].map((nav) => (
            <span
              key={nav}
              className="rounded-full bg-white/80 px-2.5 py-1 text-[10px] font-medium text-brown/70"
            >
              {nav}
            </span>
          ))}
        </div>
      </div>

      <div className="space-y-3 p-5">
        {/* Hero band */}
        <div className="rounded-xl bg-gold/50 p-4">
          <p className="text-sm font-bold text-ink">
            Beauty &amp; hair care in the heart of the city
          </p>
          <p className="mt-1 text-[11px] text-brown/60">
            Open Tue – Sat, 9:00 AM – 6:00 PM
          </p>
          <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1.5 text-[10px] font-semibold text-white">
            <IconCalendarCheck className="h-3 w-3" />
            Book an appointment
          </span>
        </div>

        {/* Services */}
        <div className="rounded-xl border border-brown/10 p-4">
          <p className="mb-2 text-xs font-semibold text-brown/70">Services</p>
          <ul className="space-y-2">
            {services.map((service) => (
              <li
                key={service.name}
                className="flex items-center justify-between gap-2 text-[11px]"
              >
                <span className="min-w-0 truncate font-medium text-ink/80">
                  {service.name}
                </span>
                <span className="shrink-0 text-brown/50">{service.duration}</span>
                <span className="shrink-0 font-semibold text-ink">
                  {service.price}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Request form teaser */}
        <div className="rounded-xl bg-soft p-4">
          <p className="mb-2 text-xs font-semibold text-brown/70">
            Send a request
          </p>
          <div className="space-y-2">
            <div className="rounded-lg bg-white px-3 py-2 text-[11px] text-brown/40">
              Your name
            </div>
            <div className="rounded-lg bg-white px-3 py-2 text-[11px] text-brown/40">
              Preferred service
            </div>
            <span className="block w-full rounded-lg bg-golden py-2 text-center text-[11px] font-semibold text-ink">
              Submit request
            </span>
          </div>
        </div>

        {/* Reviews */}
        <div className="flex items-center gap-2 rounded-xl border border-brown/10 px-4 py-3">
          <div className="flex -space-x-1">
            {["S", "A", "W"].map((letter) => (
              <span
                key={letter}
                className="flex h-5 w-5 items-center justify-center rounded-full border border-white bg-gold text-[8px] font-bold text-ink"
              >
                {letter}
              </span>
            ))}
          </div>
          <div className="flex gap-0.5">
            {[0, 1, 2, 3, 4].map((star) => (
              <IconStar
                key={star}
                className="h-3 w-3 fill-golden text-ink"
              />
            ))}
          </div>
          <span className="text-[10px] text-brown/50">
            Loved by 120+ customers
          </span>
        </div>
      </div>
    </div>
  );
}
