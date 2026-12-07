"use client";

import { useShop } from "@/components/shop/ShopChrome";
import { ShopButton, ShopCard } from "@/components/shop/ShopTheme";

/**
 * Booking cart / summary: multiple services in one booking, per-item remove,
 * subtotal only when every item has a confirmed price. Unpriced items show a
 * "final price confirmed by the business" notice instead of RM0.
 */
export default function CartShell({ slug }: { slug: string }) {
  const { cart, removeItem, clearCart, subtotal } = useShop();

  return (
    <section className="px-5 py-10 sm:px-12">
      <div className="mx-auto max-w-2xl">
        <h1 className="mb-2 text-2xl font-bold">Booking Cart</h1>
        <p className="mb-6 text-sm opacity-70">
          Add multiple services to one appointment — remove any you no longer want.
        </p>

        {cart.length === 0 ? (
          <ShopCard className="p-8 text-center">
            <p className="font-semibold">Your booking cart is empty.</p>
            <p className="mt-1 text-sm opacity-70">
              Browse the shop and add services you would like to book.
            </p>
            <div className="mt-4">
              <ShopButton href={`/shop/${slug}/services`}>Browse Services</ShopButton>
            </div>
          </ShopCard>
        ) : (
          <>
            <div className="space-y-3">
              {cart.map((item) => (
                <ShopCard key={item.serviceId} className="flex items-center justify-between gap-3 p-4">
                  <div>
                    <p className="font-bold">{item.name}</p>
                    {item.duration && (
                      <p className="text-xs opacity-60">⏱ {item.duration}</p>
                    )}
                    <p className="mt-0.5 text-sm font-semibold">
                      {item.price ?? (
                        <span className="italic opacity-75">
                          Price to be confirmed by the business
                        </span>
                      )}
                    </p>
                  </div>
                  <button
                    onClick={() => removeItem(item.serviceId)}
                    className="rounded-full px-3 py-1.5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50"
                  >
                    Remove
                  </button>
                </ShopCard>
              ))}
            </div>

            <ShopCard className="mt-5 p-5">
              {subtotal !== null ? (
                <div className="flex items-center justify-between">
                  <span className="font-bold">Subtotal</span>
                  <span className="text-lg font-bold">{formatSubtotal(subtotal)}</span>
                </div>
              ) : (
                <p className="text-sm italic opacity-80">
                  Some selected services have no confirmed price yet — the final
                  total will be confirmed by the business.
                </p>
              )}
            </ShopCard>

            <div className="mt-6 flex flex-wrap gap-3">
              <ShopButton href={`/shop/${slug}/book`}>Continue to Booking</ShopButton>
              <ShopButton variant="outline" onClick={clearCart}>
                Clear Cart
              </ShopButton>
              <ShopButton variant="ghost" href={`/shop/${slug}/services`}>
                Add more services
              </ShopButton>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

/** Subtotal formatting: shows the raw sum in the first item's currency style. */
function formatSubtotal(total: number): string {
  // Keep it simple: whole-number friendly display. Currency wording comes
  // from the individual item prices the owner entered.
  return `${Number.isInteger(total) ? total : total.toFixed(2)}`;
}
