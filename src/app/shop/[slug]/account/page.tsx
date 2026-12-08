import { Suspense } from "react";
import { ShopPage } from "@/components/shop/ShopPage";
import AccountShell from "./AccountShell";

/**
 * Customer account page under /shop/[slug]/account: login/register for
 * customers, profile view + sign out when signed in. The `next` query param
 * (validated to stay inside this shop's routes) controls where a customer
 * continues after signing in. Params are awaited inside <Suspense> per the
 * documented cacheComponents pattern used by every shop route.
 */
export default function ShopAccountPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <ShopAccountContent params={params} />
    </Suspense>
  );
}

async function ShopAccountContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <ShopPage slug={slug}>
      <AccountShell slug={slug} />
    </ShopPage>
  );
}
