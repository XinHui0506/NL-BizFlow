"use client";

import Link from "next/link";
import { useShop } from "@/components/shop/ShopChrome";
import {
  PricePill,
  DurationLabel,
  ShopButton,
  ShopCard,
} from "@/components/shop/ShopTheme";

/**
 * Shop home page: hero banner, business intro, featured services, contact
 * info and opening hours. Branding (colours/font) comes entirely from the
 * published WebsiteConfig via ShopChrome.
 */
export default function ShopShell({ slug }: { slug: string }) {
  const { config } = useShop();
  const c = config.content;
  const theme = useShop().theme;
  const featured = c.services.slice(0, 4);

  return (
    <div>
      {/* Hero / banner */}
      <section
        className="relative overflow-hidden px-5 py-14 text-center text-white sm:px-12 sm:py-20"
        style={{
          background: `linear-gradient(135deg, ${theme.dark} 0%, ${theme.primary}22 100%)`,
        }}
      >
        {c.heroImageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={c.heroImageUrl}
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-25"
          />
        )}
        <div className="relative mx-auto max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] opacity-80">
            {c.tagline}
          </p>
          <h1
            className={`mt-3 text-3xl font-bold leading-tight sm:text-5xl ${
              config.template === "elegant" ? "italic" : ""
            }`}
          >
            {c.heroHeadline}
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm opacity-90 sm:text-base">
            {c.heroSubtext}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <ShopButton href={`/shop/${slug}/services`}>Browse Services</ShopButton>
            <ShopButton href={`/shop/${slug}/book`} variant="outline">
              Book Appointment
            </ShopButton>
          </div>
        </div>
      </section>

      {/* About */}
      {c.aboutText && (
        <section className="px-5 py-10 sm:px-12">
          <h2 className="mb-4 text-center text-xl font-bold sm:text-2xl">
            About Us
          </h2>
          <p className="mx-auto max-w-2xl text-center leading-relaxed opacity-80">
            {c.aboutText}
          </p>
        </section>
      )}

      {/* Featured services */}
      {featured.length > 0 && (
        <section className="px-5 py-10 sm:px-12">
          <h2 className="mb-5 text-center text-xl font-bold sm:text-2xl">
            Featured Services & Products
          </h2>
          <div className="mx-auto grid max-w-4xl gap-4 sm:grid-cols-2">
            {featured.map((s) => (
              <Link key={s.id} href={`/shop/${slug}/services/${s.id}`} className="block">
                <ShopCard className="h-full p-5 transition-transform hover:-translate-y-0.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold">{s.name}</h3>
                    <PricePill service={s} />
                  </div>
                  {s.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={s.imageUrl}
                      alt={s.name}
                      className="mt-3 aspect-[4/3] w-full rounded-xl object-cover"
                    />
                  )}
                  <p className="mt-1.5 text-sm opacity-75">{s.description}</p>
                  <div className="mt-2"><DurationLabel service={s} /></div>
                </ShopCard>
              </Link>
            ))}
          </div>
          <div className="mt-6 text-center">
            <ShopButton href={`/shop/${slug}/services`} variant="outline">
              View All Services
            </ShopButton>
          </div>
        </section>
      )}

      {/* Contact + hours */}
      <section className="px-5 py-10 sm:px-12">
        <div className="mx-auto grid max-w-4xl gap-4 sm:grid-cols-2">
          <ShopCard className="p-5">
            <h3 className="mb-3 font-bold">Contact Information</h3>
            <div className="space-y-1 text-sm opacity-80">
              {c.phone && <p>📞 {c.phone}</p>}
              {c.email && <p>✉️ {c.email}</p>}
              {c.address && <p>📍 {c.address}</p>}
              {!c.phone && !c.email && !c.address && (
                <p className="opacity-60">No contact details added yet.</p>
              )}
            </div>
          </ShopCard>
          <ShopCard className="p-5">
            <h3 className="mb-3 font-bold">Opening Hours</h3>
            {c.hours.length > 0 ? (
              <div className="text-sm">
                {c.hours.map((h) => (
                  <div key={h.id} className="flex justify-between py-1">
                    <span className="font-semibold">{h.days}</span>
                    <span className="opacity-75">{h.time}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm opacity-60">No hours added.</p>
            )}
          </ShopCard>
        </div>
      </section>
    </div>
  );
}
