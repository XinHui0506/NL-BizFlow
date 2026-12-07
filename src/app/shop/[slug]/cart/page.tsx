import { Suspense } from "react";
import { ShopPage } from "@/components/shop/ShopPage";
import CartShell from "./CartShell";

/**
 * Public shop route under /shop/[slug]. The params PROMISE is passed down and
 * awaited inside the Suspense boundary (the documented cacheComponents
 * pattern) so the static shell streams immediately and the slug-specific UI
 * resolves within the boundary.
 */
export default function ShopCartPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <ShopPageShell params={params} />
  );
}

async function ShopPageShell({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <ShopCartContent params={params} />
    </Suspense>
  );
}

async function ShopCartContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <ShopPage slug={slug}>
      <CartShell slug={slug} />
    </ShopPage>
  );
}
