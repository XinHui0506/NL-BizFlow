"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createDefaultConfig,
  loadWebsite,
  type StoredWebsite,
  type WebsiteConfig,
} from "@/lib/website";
import { loadWebsiteRemote } from "@/lib/website-remote";
import { getCurrentOwner } from "@/lib/owner-session";
import { lookupSlugForBusiness } from "@/lib/shop-public";
import { ShopPage } from "@/components/shop/ShopPage";
import HomeShell from "@/app/shop/[slug]/ShopShell";

/**
 * Internal Builder Preview route: /site/{businessId}?preview=1
 *
 * Renders the SAME customer-facing website as /shop/{slug} — identical
 * ShopChrome, shells and built-in functionality — against the owner's
 * UNPUBLISHED DRAFT WebsiteConfig. The draft is read from the owner-locked
 * websiteDrafts collection (or the owner-scoped localStorage mirror when the
 * cloud is unreachable); it is never published or overwritten just to
 * preview it.
 *
 * WITHOUT ?preview=1 this route is no longer a customer website: it simply
 * redirects to the official public shop /shop/{slug} (one business = one
 * public link). If the slug cannot be resolved, the visitor sees a notice
 * instead of a guessed URL.
 */
export default function PublicSiteLoader({
  businessId,
}: {
  businessId: string;
}) {
  const router = useRouter();
  const [isPreview, setIsPreview] = useState(false);
  const [draftConfig, setDraftConfig] = useState<WebsiteConfig | null>(null);
  const [slug, setSlug] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const params = new URLSearchParams(window.location.search);
      const isPreview = params.get("preview") === "1";
      // Prefer an explicitly passed slug (dashboard/builder links know the
      // username); fall back to the reverse lookup on the usernames map.
      const slugParam = params.get("slug");
      const resolvedSlug =
        slugParam && /^[a-z0-9-]+$/.test(slugParam)
          ? slugParam
          : await lookupSlugForBusiness(businessId).catch(() => null);

      if (!isPreview) {
        // Not a preview: /site is not a customer website. Send visitors to
        // the official public shop when its slug is known.
        if (resolvedSlug) {
          router.replace(`/shop/${resolvedSlug}`);
          return;
        }
        if (!cancelled) {
          setFailed(true);
          setReady(true);
        }
        return;
      }

      // Preview: load the owner's draft. The remote read is owner-locked;
      // fall back to this browser's owner-scoped local mirror when the cloud
      // is unreachable, then to a fresh default so the preview is never empty.
      let store: StoredWebsite;
      try {
        store = await loadWebsiteRemote(businessId);
      } catch {
        store = { draft: null, published: null, publishedAt: null };
      }
      const localUid = getCurrentOwner()?.uid ?? null;
      const local = loadWebsite(businessId, localUid);
      const cfg =
        store.draft ??
        local.draft ??
        local.published ??
        createDefaultConfig(businessId, "My Business");

      if (!cancelled) {
        setIsPreview(true);
        setDraftConfig(cfg);
        setSlug(resolvedSlug);
        setReady(true);
        // Use the business logo as the browser favicon when available.
        const logo = cfg.content.logoUrl;
        if (logo) {
          let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
          if (!link) {
            link = document.createElement("link");
            link.rel = "icon";
            document.head.appendChild(link);
          }
          link.href = logo;
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [businessId, router]);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream">
        <p className="text-sm text-brown/70">Loading preview…</p>
      </div>
    );
  }

  // Non-preview visit with no resolvable slug: /site no longer acts as a
  // public website, so there is nothing to fall back to (no invented URLs).
  if (failed) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-cream px-6 text-center">
        <p className="text-lg font-bold text-ink">Website moved.</p>
        <p className="max-w-sm text-sm text-brown/70">
          The public shop website now lives at /shop/&#123;business-name&#125;.
          Please use the link provided by the business.
        </p>
        <Link
          href="/"
          className="mt-2 rounded-full bg-golden px-5 py-2.5 text-sm font-semibold text-ink shadow-md shadow-golden/30 transition-all hover:-translate-y-0.5 hover:bg-gold"
        >
          Go to NL BizFlow
        </Link>
      </div>
    );
  }

  if (!draftConfig) return null;

  // isPreview is always true at this point (the non-preview paths redirect
  // or fail earlier); keep the banner conditional so the flag stays the
  // single source of truth for "this is a draft view".
  return (
    <div className="min-h-screen">
      {isPreview && (
        <div className="sticky top-0 z-50 flex items-center justify-between gap-3 bg-ink px-4 py-2 text-gold">
          <span className="text-xs font-semibold">
            Preview mode — this is a draft and not yet visible to customers.
            Publishing makes it live at /shop/{slug ?? "{your-shop-name}"}.
          </span>
          <span className="rounded-full bg-gold px-3 py-1 text-[11px] font-bold text-ink">
            PREVIEW
          </span>
        </div>
      )}
      <ShopPage
        slug={slug ?? `preview-${businessId.slice(0, 8)}`}
        preloadedConfig={draftConfig}
        businessId={businessId}
        preview
      >
        <HomeShell slug={slug ?? `preview-${businessId.slice(0, 8)}`} />
      </ShopPage>
    </div>
  );
}
