import { Suspense } from "react";
import { ShopPage } from "@/components/shop/ShopPage";
import ServicesShell from "./ServicesShell";

/**
 * Public shop route under /shop/[slug]. The params PROMISE is passed down and
 * awaited inside the Suspense boundary (the documented cacheComponents
 * pattern) so the static shell streams immediately and the slug-specific UI
 * resolves within the boundary.
 */
export default function ShopServicesPage({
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
      <ShopServicesContent params={params} />
    </Suspense>
  );
}

async function ShopServicesContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <ShopPage slug={slug}>
      <ServicesShell slug={slug} />
    </ShopPage>
  );
}
