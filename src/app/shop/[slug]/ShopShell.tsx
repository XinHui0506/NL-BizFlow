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
 * Shop home page: hero banner, business intro, featured products, gallery,
 * testimonials, FAQ, contact info and opening hours. Branding (colours/font)
 * comes entirely from the website WebsiteConfig via ShopChrome.
 *
 * The owner's Section Toggles (config.sections) are respected in BOTH public
 * and preview modes: a section renders only when its toggle is on (identical
 * gating to the builder's own preview renderer).
 */
export default function ShopShell({ slug }: { slug: string }) {
  const { config } = useShop();
  const c = config.content;
  const theme = useShop().theme;
  const sections = config.sections;
  const featured = sections.services ? c.services.slice(0, 4) : [];

  return (
    <div>
      {/* Hero / banner */}
      {sections.hero && (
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
              <ShopButton href={`/shop/${slug}/services`}>Browse Products</ShopButton>
              <ShopButton href={`/shop/${slug}/book`} variant="outline">
                Book Appointment
              </ShopButton>
            </div>
          </div>
        </section>
      )}

      {/* About */}
      {sections.about && c.aboutText && (
        <section className="px-5 py-10 sm:px-12">
          <h2 className="mb-4 text-center text-xl font-bold sm:text-2xl">
            About Us
          </h2>
          <p className="mx-auto max-w-2xl text-center leading-relaxed opacity-80">
            {c.aboutText}
          </p>
        </section>
      )}

      {/* Featured products */}
      {featured.length > 0 && (
        <section className="px-5 py-10 sm:px-12">
          <h2 className="mb-5 text-center text-xl font-bold sm:text-2xl">
            Featured Products & Services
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
              View All Products
            </ShopButton>
          </div>
        </section>
      )}

      {/* Gallery */}
      {sections.gallery && c.galleryImageUrls.length > 0 && (
        <section className="px-5 py-10 sm:px-12">
          <h2 className="mb-5 text-center text-xl font-bold sm:text-2xl">Gallery</h2>
          <div className="mx-auto grid max-w-4xl grid-cols-2 gap-3 sm:grid-cols-3">
            {c.galleryImageUrls.map((url, i) => (
              <div
                key={i}
                className="overflow-hidden rounded-2xl border"
                style={{ borderColor: "color-mix(in srgb, var(--sp) 35%, transparent)" }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={url}
                  alt={`Gallery photo ${i + 1}`}
                  className="aspect-[4/3] w-full object-cover transition-transform hover:scale-105"
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Testimonials */}
      {sections.testimonials && c.testimonials.length > 0 && (
        <section className="px-5 py-10 sm:px-12">
          <h2 className="mb-5 text-center text-xl font-bold sm:text-2xl">
            Testimonials
          </h2>
          <div className="mx-auto grid max-w-4xl gap-4 sm:grid-cols-2">
            {c.testimonials.map((t) => (
              <ShopCard key={t.id} className="p-5">
                <blockquote className="text-sm italic leading-relaxed opacity-85">
                  “{t.text}”
                </blockquote>
                <figcaption className="mt-3 text-xs font-bold" style={{ color: "var(--sd)" }}>
                  — {t.name}
                </figcaption>
              </ShopCard>
            ))}
          </div>
        </section>
      )}

      {/* FAQ */}
      {sections.faq && c.faq.length > 0 && (
        <section className="px-5 py-10 sm:px-12">
          <h2 className="mb-5 text-center text-xl font-bold sm:text-2xl">
            Frequently Asked Questions
          </h2>
          <div className="mx-auto max-w-2xl space-y-3">
            {c.faq.map((f) => (
              <details key={f.id} className="rounded-2xl border bg-white p-4" style={{ borderColor: "color-mix(in srgb, var(--sp) 30%, transparent)" }}>
                <summary className="cursor-pointer text-sm font-bold">{f.question}</summary>
                <p className="mt-2 text-sm opacity-75">{f.answer}</p>
              </details>
            ))}
          </div>
        </section>
      )}

      {/* Contact + hours */}
      {(sections.contact || sections.hours) && (
        <section className="px-5 py-10 sm:px-12">
          <div className="mx-auto grid max-w-4xl gap-4 sm:grid-cols-2">
            {sections.contact && (
              <ShopCard className="p-5">
                <h3 className="mb-3 font-bold">Contact Information</h3>
                <div className="space-y-1 text-sm opacity-80">
                  {c.phone && <p>📞 {c.phone}</p>}
                  {c.email && <p>✉️ {c.email}</p>}
                  {c.address && <p>📍 {c.address}</p>}
                  {c.whatsapp && (
                    <a
                      href={`https://wa.me/${c.whatsapp.replace(/[^0-9]/g, "")}`}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold underline"
                      style={{ color: "var(--sd)" }}
                    >
                      Chat on WhatsApp
                    </a>
                  )}
                  {!c.phone && !c.email && !c.address && (
                    <p className="opacity-60">No contact details added yet.</p>
                  )}
                </div>
              </ShopCard>
            )}
            {sections.hours && (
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
            )}
          </div>
        </section>
      )}
    </div>
  );
}
