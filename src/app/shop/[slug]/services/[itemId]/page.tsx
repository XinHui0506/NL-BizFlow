import { Suspense } from "react";
import { ShopPage } from "@/components/shop/ShopPage";
import ItemShell from "./ItemShell";

/**
 * Public shop route under /shop/[slug]. The params PROMISE is passed down and
 * awaited inside the Suspense boundary (the documented cacheComponents
 * pattern) so the static shell streams immediately and the slug-specific UI
 * resolves within the boundary.
 */
export default function ShopItemPage({
  params,
}: {
  params: Promise<{ slug: string; itemId: string }>;
}) {
  return (
    <ShopPageShell params={params} />
  );
}

async function ShopPageShell({
  params,
}: {
  params: Promise<{ slug: string; itemId: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <ShopItemContent params={params} />
    </Suspense>
  );
}

async function ShopItemContent({
  params,
}: {
  params: Promise<{ slug: string; itemId: string }>;
}) {
  const { slug, itemId } = await params;
  return (
    <ShopPage slug={slug}>
      <ItemShell slug={slug} itemId={itemId} />
    </ShopPage>
  );
}
