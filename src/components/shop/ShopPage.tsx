"use client";

import { useEffect, useState } from "react";
import { resolveShop, type ShopLookup } from "@/lib/shop-public";
import { ShopChrome } from "./ShopChrome";
import { ShopLoading, ShopUnavailable } from "./ShopTheme";
import type { WebsiteConfig } from "@/lib/website";

/**
 * Resolves /shop/[slug] to the published WebsiteConfig and wraps children in
 * the shared shop chrome (theme + navigation + cart). Every shop page uses
 * this wrapper so branding and navigation are identical everywhere.
 *
 * Builder Preview integration: when `preloadedConfig` is supplied, the normal
 * published-config resolver is skipped entirely and the given config is
 * rendered (the caller decides whether it is the owner's draft). `preview`
 * labels the context so shells can tell preview from the public shop, and
 * `businessId` is threaded through for booking-data writes. Without these
 * props the behavior is exactly the /shop/{slug} published flow.
 */
export function ShopPage({
  slug,
  preloadedConfig,
  businessId,
  preview = false,
  children,
}: {
  slug: string;
  /** Pre-resolved config (e.g. the owner's draft in builder preview mode). */
  preloadedConfig?: WebsiteConfig;
  /** The owner uid; optional in preview when the caller knows it. */
  businessId?: string | null;
  /** Marks the context as builder preview instead of the public shop. */
  preview?: boolean;
  children: React.ReactNode;
}) {
  const [lookup, setLookup] = useState<ShopLookup | null>(null);

  const resolverNeeded = !preloadedConfig;

  useEffect(() => {
    if (!resolverNeeded) return;
    let cancelled = false;
    resolveShop(slug).then((result) => {
      if (!cancelled) setLookup(result);
    });
    return () => {
      cancelled = true;
    };
  }, [slug, resolverNeeded]);

  if (preloadedConfig) {
    return (
      <ShopChrome
        slug={slug}
        config={preloadedConfig}
        businessId={businessId ?? null}
        preview={preview}
      >
        {children}
      </ShopChrome>
    );
  }

  if (!lookup) return <ShopLoading />;
  if (!lookup.ok) return <ShopUnavailable reason={lookup.reason} />;

  return (
    <ShopChrome
      slug={slug}
      config={lookup.config}
      businessId={lookup.businessId}
      preview={false}
    >
      {children}
    </ShopChrome>
  );
}
