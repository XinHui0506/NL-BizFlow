"use client";

import { useShop } from "@/components/shop/ShopChrome";
import { ShopButton, ShopCard } from "@/components/shop/ShopTheme";
import { cartPriceSummary, entryQuantity, formatRM, parsePrice } from "@/lib/shop-public";

/**
 * Cart page: per-item remove, per-item price, and a summary implementing the
 * three pricing cases:
 * - A: all items priced      -> Total (RM) shown.
 * - B: some items priced     -> known amount shown as a partial subtotal, NOT
 *                               the final total, with a business-confirmation note.
 * - C: no items priced       -> no amounts at all, note only.
 * A missing price stays missing (never RM0); an owner-entered 0 is a real
 * price. All amounts use one consistent RM format.
 */
export default function CartShell({ slug }: { slug: string }) {
  const { cart, changeItemQuantity, clearCart } = useShop();
  const summary = cartPriceSummary(cart);
  // Case A only when every item is priced; Case B is the partial view.
  const allPriced = cart.length > 0 && summary.unpricedCount === 0;

  return (
    <section className="px-5 py-10 sm:px-12">
      <div className="mx-auto max-w-2xl">
        <h1 className="mb-2 text-2xl font-bold">Cart</h1>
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
              <ShopButton href={`/shop/${slug}/services`}>Browse Products</ShopButton>
            </div>
          </ShopCard>
        ) : (
          <>
            <div className="space-y-3">
              {cart.map((item) => {
                // Blank/unparseable stays missing; an explicit 0 is a price.
                const itemPrice = item.price === null ? null : parsePrice(item.price);
                const qty = entryQuantity(item);
                const lineTotal = itemPrice !== null ? itemPrice * qty : null;
                return (
                  <ShopCard key={item.serviceId} className="flex items-center justify-between gap-3 p-4">
                    <div>
                      <p className="font-bold">{item.name}</p>
                      {item.duration && (
                        <p className="text-xs opacity-60">⏱ {item.duration}</p>
                      )}
                      <p className="mt-0.5 text-sm font-semibold">
                        {lineTotal !== null ? (
                          <>
                            {formatRM(lineTotal)}
                            {qty > 1 && (
                              <span className="ml-1 text-xs font-normal opacity-70">
                                ({formatRM(itemPrice!)} × {qty})
                              </span>
                            )}
                          </>
                        ) : (
                          <span className="italic opacity-75">
                            Final price will be confirmed by the business
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {/* − / + quantity controls; − at qty 1 removes the item */}
                      <button
                        onClick={() => changeItemQuantity(item.serviceId, -1)}
                        aria-label={`Decrease quantity of ${item.name}`}
                        className="h-8 w-8 rounded-full border text-sm font-bold transition-colors"
                        style={{ borderColor: "color-mix(in srgb, var(--sp) 45%, transparent)", color: "var(--sd)" }}
                      >
                        −
                      </button>
                      <span className="w-6 text-center text-sm font-bold">{qty}</span>
                      <button
                        onClick={() => changeItemQuantity(item.serviceId, +1)}
                        aria-label={`Increase quantity of ${item.name}`}
                        className="h-8 w-8 rounded-full border text-sm font-bold transition-colors"
                        style={{ borderColor: "color-mix(in srgb, var(--sp) 45%, transparent)", color: "var(--sd)" }}
                      >
                        +
                      </button>
                    </div>
                  </ShopCard>
                );
              })}
            </div>

            <ShopCard className="mt-5 p-5">
              {allPriced ? (
                // Case A: complete total
                <div className="flex items-center justify-between">
                  <span className="font-bold">Total</span>
                  <span className="text-lg font-bold">{formatRM(summary.pricedTotal!)}</span>
                </div>
              ) : summary.pricedTotal !== null ? (
                // Case B: partial subtotal from priced items only
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold opacity-80">
                      Subtotal for {summary.pricedCount} priced item
                      {summary.pricedCount === 1 ? "" : "s"}
                    </span>
                    <span className="font-bold">{formatRM(summary.pricedTotal)}</span>
                  </div>
                  <p className="text-sm italic opacity-80">
                    {summary.unpricedCount} item
                    {summary.unpricedCount === 1 ? " has" : "s have"} no price yet — the
                    final price will be confirmed by the business.
                  </p>
                </div>
              ) : (
                // Case C: nothing priced — no amounts, note only
                <p className="text-sm italic opacity-80">
                  No prices are confirmed yet — the final price will be
                  confirmed by the business.
                </p>
              )}
            </ShopCard>

            <div className="mt-6 flex flex-wrap gap-3">
              <ShopButton href={`/shop/${slug}/book`}>Continue to Booking</ShopButton>
              <ShopButton variant="outline" onClick={clearCart}>
                Clear Cart
              </ShopButton>
              <ShopButton variant="ghost" href={`/shop/${slug}/services`}>
                Add more items
              </ShopButton>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
