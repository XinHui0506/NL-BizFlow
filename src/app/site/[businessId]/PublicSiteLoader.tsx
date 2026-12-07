"use client";

import { useEffect, useState } from "react";
import { WebsitePreview } from "@/components/builder/WebsitePreview";
import {
  createDefaultConfig,
  loadWebsite,
  websiteStatus,
  type StoredWebsite,
  type WebsiteConfig,
} from "@/lib/website";
import { loadWebsiteRemote } from "@/lib/website-remote";
import { getCurrentOwner } from "@/lib/owner-session";
import Link from "next/link";

/**
 * Client loader for the public site page.
 *
 * Reads the PUBLISHED config from Firestore (`websitePublished/{businessId}`,
 * publicly readable per the security rules — it contains only the public shop
 * content). localStorage is the offline fallback for preview mode so owners
 * can preview their current draft even if cloud access is unavailable.
 *
 * When `?preview=1` is present and no published version exists, the draft
 * (or a fresh default) is rendered so owners can preview before publishing.
 */
export default function PublicSiteLoader({
  businessId,
  imageOrigin,
}: {
  businessId: string;
  imageOrigin: string;
}) {
  const [config, setConfig] = useState<WebsiteConfig | null>(null);
  const [isPreview, setIsPreview] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const params = new URLSearchParams(window.location.search);
      const preview = params.get("preview") === "1";
      setIsPreview(preview);

      let store: StoredWebsite;
      let cloudFailed = false;
      try {
        store = await loadWebsiteRemote(businessId);
      } catch {
        // Cloud unreachable (e.g. updated rules not deployed yet). Fall back
        // to this browser's local mirror, but never claim a site is live
        // from an unverified source.
        store = { draft: null, published: null, publishedAt: null };
        cloudFailed = true;
      }

      const status = websiteStatus(store);
      // Local fallback reads must be owner-scoped (keys are namespaced by
      // owner UID since the isolation change).
      const localUid = getCurrentOwner()?.uid ?? null;
      let cfg: WebsiteConfig | null = null;
      if (status === "published" && store.published) {
        cfg = store.published;
      } else if (preview) {
        // Owner previewing before publishing: prefer the draft, then the
        // local copy, then a default so the preview is never empty.
        const local = loadWebsite(businessId, localUid);
        cfg =
          store.draft ??
          local.draft ??
          local.published ??
          createDefaultConfig(businessId, "My Business");
      } else if (cloudFailed) {
        // Non-preview customers: when we cannot verify a published version,
        // show the local published copy only if this browser has one.
        cfg = loadWebsite(businessId, localUid).published ?? null;
      }
      if (!cancelled) {
        setConfig(cfg);
        setReady(true);
        // Use the business logo as the browser favicon when available.
        const logo = cfg?.content.logoUrl;
        if (logo) {
          let link = document.querySelector<HTMLLinkElement>(
            "link[rel~='icon']",
          );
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
  }, [businessId]);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream">
        <p className="text-sm text-brown/70">Loading website…</p>
      </div>
    );
  }

  if (!config) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-cream px-6 text-center">
        <p className="text-lg font-bold text-ink">This website is not published yet.</p>
        <p className="max-w-sm text-sm text-brown/70">
          The business owner has not published this site. Please check back
          later.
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

  return (
    <div className="min-h-screen">
      {isPreview && (
        <div className="sticky top-0 z-50 flex items-center justify-between gap-3 bg-ink px-4 py-2 text-gold">
          <span className="text-xs font-semibold">
            Preview mode — this is how your website will look when published.
          </span>
          <span className="rounded-full bg-gold px-3 py-1 text-[11px] font-bold text-ink">
            PREVIEW
          </span>
        </div>
      )}
      <WebsitePreview config={config} mode="desktop" demoImageOrigin={imageOrigin} />
    </div>
  );
}
