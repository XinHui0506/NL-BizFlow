import { Suspense } from "react";
import { ShopPage } from "@/components/shop/ShopPage";
import BookingDetailsShell from "./BookingDetailsShell";

/**
 * Single appointment detail page under /shop/[slug]/history/[bookingId].
 * Ownership is enforced in BookingDetailsShell via the customer session
 * (only bookings whose customerUid matches the signed-in customer render).
 * Params are awaited inside <Suspense> per the documented cacheComponents
 * pattern used by every shop route.
 */
export default async function ShopBookingDetailsPage({
  params,
}: {
  params: Promise<{ slug: string; bookingId: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <ShopBookingDetailsContent params={params} />
    </Suspense>
  );
}

async function ShopBookingDetailsContent({
  params,
}: {
  params: Promise<{ slug: string; bookingId: string }>;
}) {
  const { slug, bookingId } = await params;
  return (
    <ShopPage slug={slug}>
      <BookingDetailsShell slug={slug} bookingId={bookingId} />
    </ShopPage>
  );
}
