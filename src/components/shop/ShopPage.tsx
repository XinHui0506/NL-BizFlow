"use client";

import { useEffect, useState } from "react";
import { resolveShop, type ShopLookup } from "@/lib/shop-public";
import { ShopChrome } from "./ShopChrome";
import { ShopLoading, ShopUnavailable } from "./ShopTheme";

/**
 * Resolves /shop/[slug] to the published WebsiteConfig and wraps children in
 * the shared shop chrome (theme + navigation + cart). Every shop page uses
 * this wrapper so branding and navigation are identical everywhere.
 */
export function ShopPage({
  slug,
  children,
}: {
  slug: string;
  children: React.ReactNode;
}) {
  const [lookup, setLookup] = useState<ShopLookup | null>(null);

  useEffect(() => {
    let cancelled = false;
    resolveShop(slug).then((result) => {
      if (!cancelled) setLookup(result);
    });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (!lookup) return <ShopLoading />;
  if (!lookup.ok) return <ShopUnavailable reason={lookup.reason} />;

  return (
    <ShopChrome slug={slug} config={lookup.config}>
      {children}
    </ShopChrome>
  );
}
