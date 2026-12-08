import { Suspense } from "react";
import { ShopPage } from "@/components/shop/ShopPage";
import HistoryShell from "./HistoryShell";

/**
 * Customer appointment history under /shop/[slug]/history. Shows the
 * signed-in customer's appointments belonging to THIS shop only. Params are
 * awaited inside <Suspense> per the documented cacheComponents pattern used
 * by every shop route.
 */
export default function ShopHistoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <ShopHistoryContent params={params} />
    </Suspense>
  );
}

async function ShopHistoryContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <ShopPage slug={slug}>
      <HistoryShell slug={slug} />
    </ShopPage>
  );
}
