"use client";

import Link from "next/link";
import { useShop } from "@/components/shop/ShopChrome";
import { PricePill, DurationLabel, ShopCard } from "@/components/shop/ShopTheme";

/** Products & Services listing: images, names, descriptions, prices only when provided. */
export default function ServicesShell({ slug }: { slug: string }) {
  const { config } = useShop();
  const services = config.content.services;

  return (
    <section className="px-5 py-10 sm:px-12">
      <h1 className="mb-6 text-center text-2xl font-bold">Products & Services</h1>
      <div className="mx-auto grid max-w-4xl gap-4 sm:grid-cols-2">
        {services.map((s) => (
          <Link key={s.id} href={`/shop/${slug}/services/${s.id}`} className="block">
            <ShopCard className="h-full p-5 transition-transform hover:-translate-y-0.5">
              {s.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={s.imageUrl}
                  alt={s.name}
                  className="aspect-[4/3] w-full rounded-xl object-cover"
                />
              )}
              <div className="mt-3 flex items-start justify-between gap-2">
                <h3 className="font-bold">{s.name}</h3>
                <PricePill service={s} />
              </div>
              <p className="mt-1.5 text-sm opacity-75">{s.description}</p>
              <div className="mt-2 flex items-center justify-between">
                <DurationLabel service={s} />
                <span className="text-xs font-semibold underline opacity-70">
                  View details →
                </span>
              </div>
            </ShopCard>
          </Link>
        ))}
        {services.length === 0 && (
          <p className="col-span-full text-center text-sm opacity-60">
            This shop has not added any services yet.
          </p>
        )}
      </div>
    </section>
  );
}
