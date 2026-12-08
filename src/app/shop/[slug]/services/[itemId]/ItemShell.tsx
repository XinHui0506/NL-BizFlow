"use client";

import Link from "next/link";
import { useState } from "react";
import { useShop } from "@/components/shop/ShopChrome";
import { PricePill, DurationLabel, ShopButton, ShopCard } from "@/components/shop/ShopTheme";
import { durationOf } from "@/lib/shop-public";

/**
 * Individual service / product details. Price and duration appear only when
 * the owner provided them. Every bookable service offers Add to Booking;
 * the confirmation area links straight to the cart so customers always have
 * a path forward even before the builder starts writing durations.
 */
export default function ItemShell({ slug, itemId }: { slug: string; itemId: string }) {
  const { config, addItem, cart } = useShop();
  const service = config.content.services.find((s) => s.id === itemId);
  const duration = service ? durationOf(service) : null;
  const [justAdded, setJustAdded] = useState(false);

  if (!service) {
    return (
      <section className="px-5 py-16 text-center">
        <p className="font-bold">This item could not be found.</p>
        <div className="mt-4">
          <ShopButton href={`/shop/${slug}/services`} variant="outline">
            Back to Products
          </ShopButton>
        </div>
      </section>
    );
  }

  const inCart = cart.some((i) => i.serviceId === service.id);

  return (
    <section className="px-5 py-10 sm:px-12">
      <div className="mx-auto max-w-2xl">
        <Link href={`/shop/${slug}/services`} className="text-sm font-semibold underline opacity-70">
          ← Back to Products
        </Link>
        <ShopCard className="mt-4 p-6">
          {service.imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={service.imageUrl}
              alt={service.name}
              className="aspect-[4/3] w-full rounded-xl object-cover"
            />
          )}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold">{service.name}</h1>
            <PricePill service={service} />
            <DurationLabel service={service} />
          </div>
          {service.description && (
            <p className="mt-3 leading-relaxed opacity-80">{service.description}</p>
          )}
          {!service.price && (
            <p className="mt-3 text-sm italic opacity-70">
              Contact us for pricing — the final price will be confirmed by the business.
            </p>
          )}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <ShopButton
              onClick={() => {
                addItem({
                  serviceId: service.id,
                  name: service.name,
                  price: service.price?.trim() || null,
                  duration,
                });
                setJustAdded(true);
              }}
            >
              {inCart ? "Add One More (in cart)" : "Add to Booking"}
            </ShopButton>
            <ShopButton href={`/shop/${slug}/cart`} variant="outline">
              View Booking Cart
            </ShopButton>
            {justAdded && (
              <span
                className="text-sm font-semibold"
                style={{ color: "var(--sd)" }}
                role="status"
              >
                ✓ Added to your booking cart
              </span>
            )}
          </div>
          <p className="mt-3 text-xs opacity-60">
            Bookable services can be added to a shared appointment; this shop
            has not set durations for all items yet, so some services are
            contact-to-book only.
          </p>
        </ShopCard>
      </div>
    </section>
  );
}
