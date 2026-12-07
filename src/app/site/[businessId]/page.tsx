import PublicSiteLoader from "./PublicSiteLoader";
import { headers } from "next/headers";

export const instant = false;

/**
 * Public website page for a business: /site/{businessId}
 *
 * TEMPORARY PERSISTENCE NOTE: website configs live in the browser's
 * localStorage (see src/lib/website.ts), so this page renders a client
 * loader that reads the published config after hydration. When website
 * data moves to Firestore, the published document can be fetched
 * server-side here instead.
 */
export default async function PublicSitePage({
  params,
}: {
  params: Promise<{ businessId: string }>;
}) {
  const { businessId } = await params;
  const h = await headers();
  const host = h.get("host") ?? "localhost:3000";
  const proto = host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https";
  const imageOrigin = `${proto}://${host}`;

  return <PublicSiteLoader businessId={businessId} imageOrigin={imageOrigin} />;
}
